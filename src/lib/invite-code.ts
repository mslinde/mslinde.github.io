// Invite codes: `<name>.<expiry>.<signature>`, where the signature is an
// HMAC-SHA256 of `<name>.<expiry>` with INVITE_SECRET. Nothing is stored:
// a code is valid if its signature checks out, it hasn't expired, and its
// name isn't on INVITE_DENYLIST (comma-separated). Changing INVITE_SECRET
// cancels every invite at once.
//
// Plain TypeScript with no framework imports, so proxy.ts, the server code
// and scripts/invite.ts (run directly by Node) can all use it.
import { createHmac, timingSafeEqual } from "node:crypto";

export const INVITE_COOKIE = "invite";
/** Short-lived, readable flag: the last invite link didn't work. */
export const INVITE_ERROR_COOKIE = "invite_error";

/** Lowercase letters, digits and hyphens, up to 32 characters. */
export const INVITE_NAME = /^[a-z0-9][a-z0-9-]{0,31}$/;

export type Invite = { name: string; expires: Date };

const MIN_SECRET_LENGTH = 32;

function signature(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createInviteCode(name: string, expires: Date, secret: string): string {
  if (!INVITE_NAME.test(name)) throw new Error("Use lowercase letters, digits and hyphens (up to 32).");
  if (secret.length < MIN_SECRET_LENGTH) throw new Error(`INVITE_SECRET must be at least ${MIN_SECRET_LENGTH} characters.`);
  const payload = `${name}.${Math.floor(expires.getTime() / 1000)}`;
  return `${payload}.${signature(payload, secret)}`;
}

export function readInviteCode(code: string, secret: string, now = Date.now()): Invite | null {
  if (secret.length < MIN_SECRET_LENGTH || code.length > 200) return null;
  const [name, exp, sig, ...rest] = code.split(".");
  if (rest.length || !name || !exp || !sig || !INVITE_NAME.test(name) || !/^\d{1,12}$/.test(exp)) return null;
  const expected = Buffer.from(signature(`${name}.${exp}`, secret));
  const given = Buffer.from(sig);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  const expires = new Date(Number(exp) * 1000);
  return expires.getTime() > now ? { name, expires } : null;
}

/** Checks a code against this deployment's secret and denylist. */
export function verifyInvite(code: string | undefined): Invite | null {
  if (!code) return null;
  const invite = readInviteCode(code, process.env.INVITE_SECRET ?? "");
  if (!invite) return null;
  const denied = (process.env.INVITE_DENYLIST ?? "").split(",").map((s) => s.trim());
  return denied.includes(invite.name) ? null : invite;
}
