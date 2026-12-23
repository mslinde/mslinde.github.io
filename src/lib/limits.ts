import "server-only";
import { Redis } from "@upstash/redis";
import type { AgentInfo } from "./agents";
import { anthropic } from "./anthropic";

// Usage limits for live runs, on top of each run's own spending cap and the
// Console workspace limit:
// - one run at a time per invite;
// - LIVE_RUNS_PER_DAY runs per invite per UTC day (default 5);
// - MONTHLY_SPEND_CAP_CENTS of list cost across all invites per UTC month
//   (default 2500, i.e. $25).
//
// Starting a run reserves its full cap against the month; when the stream
// route sees the run end it settles the difference. A run nobody watches to
// the end keeps its full reservation, so the counter only ever overcounts.
//
// Counters live in Upstash Redis (UPSTASH_REDIS_REST_URL/_TOKEN, or the
// KV_REST_API_* names Vercel's integration sets). `next dev` without them
// uses an in-memory store; anywhere else without them, live runs are off.

type Store = {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds: number, opts?: { nx?: boolean }): Promise<boolean>;
  incrBy(key: string, by: number, ttlSeconds: number): Promise<number>;
  del(key: string): Promise<void>;
};

const DAY = 86_400;

function upstashStore(redis: Redis): Store {
  return {
    get: (key) => redis.get<string>(key),
    async set(key, value, ttl, opts) {
      const r = opts?.nx ? await redis.set(key, value, { ex: ttl, nx: true }) : await redis.set(key, value, { ex: ttl });
      return r === "OK";
    },
    async incrBy(key, by, ttl) {
      const [n] = await redis.pipeline().incrby(key, by).expire(key, ttl).exec<[number, number]>();
      return n;
    },
    async del(key) {
      await redis.del(key);
    },
  };
}

function memoryStore(): Store {
  const g = globalThis as { __limitsStore?: Map<string, { v: string; exp: number }> };
  const m = (g.__limitsStore ??= new Map());
  const live = (key: string) => {
    const e = m.get(key);
    if (e && e.exp <= Date.now()) m.delete(key);
    return m.get(key);
  };
  return {
    get: async (key) => live(key)?.v ?? null,
    async set(key, v, ttl, opts) {
      if (opts?.nx && live(key)) return false;
      m.set(key, { v, exp: Date.now() + ttl * 1000 });
      return true;
    },
    async incrBy(key, by, ttl) {
      const n = Number(live(key)?.v ?? 0) + by;
      m.set(key, { v: String(n), exp: Date.now() + ttl * 1000 });
      return n;
    },
    async del(key) {
      m.delete(key);
    },
  };
}

function getStore(): Store | null {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (url && token) return upstashStore(new Redis({ url, token }));
  if (process.env.NODE_ENV === "development") return memoryStore();
  return null;
}

function envInt(name: string, fallback: number): number {
  const n = Number(process.env[name]);
  return Number.isInteger(n) && n >= 0 ? n : fallback;
}

const keys = {
  active: (invite: string) => `portfolio:active:${invite}`,
  runs: (invite: string, day: string) => `portfolio:runs:${invite}:${day}`,
  spend: (month: string) => `portfolio:spend:${month}`,
  settled: (sessionId: string) => `portfolio:settled:${sessionId}`,
};
/** How long a run counts as "in progress" if its end is never seen. */
const ACTIVE_TTL = 15 * 60;

export type Refusal = { ok: false; status: number; message: string };
export type Reservation = {
  ok: true;
  /** UTC month the cost was reserved against; store it with the session. */
  month: string;
  attach(sessionId: string): Promise<void>;
  cancel(): Promise<void>;
};

/** Checks and reserves the limits for one new run. */
export async function reserveRun(invite: string, agent: AgentInfo): Promise<Reservation | Refusal> {
  const store = getStore();
  if (!store) return { ok: false, status: 503, message: "Live runs are switched off right now." };

  const now = new Date().toISOString();
  const day = now.slice(0, 10);
  const month = now.slice(0, 7);
  const perDay = envInt("LIVE_RUNS_PER_DAY", 5);
  const cap = envInt("MONTHLY_SPEND_CAP_CENTS", 2500);
  const activeKey = keys.active(invite);

  // One run at a time. A run whose end was never seen still holds the slot,
  // so ask the API whether it's actually still going.
  const current = await store.get(activeKey);
  if (current?.startsWith("sesn_")) {
    const status = await anthropic.beta.sessions.retrieve(current).then((s) => s.status, () => "terminated");
    if (status === "running" || status === "rescheduling") {
      return { ok: false, status: 429, message: "You already have a run going. Wait for it to finish." };
    }
    await store.del(activeKey);
  }
  if (!(await store.set(activeKey, "starting", ACTIVE_TTL, { nx: true }))) {
    return { ok: false, status: 429, message: "You already have a run going. Wait for it to finish." };
  }

  const runsKey = keys.runs(invite, day);
  const runs = await store.incrBy(runsKey, 1, 2 * DAY);
  if (runs > perDay) {
    await store.incrBy(runsKey, -1, 2 * DAY);
    await store.del(activeKey);
    return { ok: false, status: 429, message: `That's all ${perDay} of today's live runs. Try again tomorrow, or watch a recorded run.` };
  }

  const spendKey = keys.spend(month);
  const spent = await store.incrBy(spendKey, agent.maxCostCents, 40 * DAY);
  if (spent > cap) {
    await store.incrBy(spendKey, -agent.maxCostCents, 40 * DAY);
    await store.incrBy(runsKey, -1, 2 * DAY);
    await store.del(activeKey);
    return { ok: false, status: 503, message: "This month's budget for live runs is used up. Watch a recorded run instead." };
  }

  return {
    ok: true,
    month,
    attach: async (sessionId) => {
      await store.set(activeKey, sessionId, ACTIVE_TTL);
    },
    cancel: async () => {
      await store.incrBy(spendKey, -agent.maxCostCents, 40 * DAY);
      await store.incrBy(runsKey, -1, 2 * DAY);
      await store.del(activeKey);
    },
  };
}

/**
 * Called when a run ends: replaces its reservation with its real cost and
 * frees the invite's slot. Safe to call more than once for one session.
 */
export async function settleRun(opts: {
  sessionId: string;
  invite: string;
  month: string;
  reservedCents: number;
  costCents: number | undefined;
}): Promise<void> {
  const store = getStore();
  if (!store) return;
  if (await store.set(keys.settled(opts.sessionId), "1", 40 * DAY, { nx: true })) {
    const cost = opts.costCents === undefined ? opts.reservedCents : Math.ceil(opts.costCents);
    if (cost !== opts.reservedCents) await store.incrBy(keys.spend(opts.month), cost - opts.reservedCents, 40 * DAY);
  }
  if ((await store.get(keys.active(opts.invite))) === opts.sessionId) await store.del(keys.active(opts.invite));
}
