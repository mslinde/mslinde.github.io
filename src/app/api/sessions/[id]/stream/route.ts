import Anthropic from "@anthropic-ai/sdk";
import { getAgent } from "@/lib/agents";
import { anthropic } from "@/lib/anthropic";
import { getInvite } from "@/lib/invites";
import { settleRun } from "@/lib/limits";
import { jsonError } from "@/lib/request";
import { isTerminal, toTranscriptEvents } from "@/lib/session-events";
import type { TranscriptEvent } from "@/lib/transcript";

// A run can outlast one function invocation. When this response ends early,
// the browser's EventSource reconnects and the history replay below picks up
// where it left off.
export const maxDuration = 300;

const HEARTBEAT_MS = 15_000;

// Streams one session's events to the browser as server-sent events, in the
// compact TranscriptEvent format. Each connection opens the upstream stream
// first, then replays the full history (deduplicated by event ID), then
// follows the live stream until the run ends.
export async function GET(req: Request, ctx: RouteContext<"/api/sessions/[id]/stream">) {
  const invite = await getInvite();
  if (!invite) return jsonError(401, "Live runs need an invite.");

  const { id } = await ctx.params;
  if (!/^sesn_[A-Za-z0-9]+$/.test(id)) return jsonError(404, "No such run.");

  let metadata: Record<string, string>;
  try {
    const session = await anthropic.beta.sessions.retrieve(id);
    metadata = session.metadata ?? {};
    if (metadata.site !== "portfolio" || metadata.invite !== invite.name) {
      return jsonError(404, "No such run.");
    }
  } catch (err) {
    if (err instanceof Anthropic.NotFoundError) return jsonError(404, "No such run.");
    console.error("Failed to load session", err);
    return jsonError(502, "Couldn't load the run.");
  }

  const upstream = await anthropic.beta.sessions.events.stream(
    id,
    { event_deltas: ["agent.message"] },
    { signal: req.signal },
  );
  const encoder = new TextEncoder();
  let heartbeat: ReturnType<typeof setInterval> | undefined;

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      let open = true;
      const write = (chunk: string) => {
        if (open) controller.enqueue(encoder.encode(chunk));
      };
      const send = (ev: TranscriptEvent) => {
        const idLine = ev.type === "text_delta" ? "" : `id: ${ev.id}\n`;
        write(`${idLine}data: ${JSON.stringify(ev)}\n\n`);
      };
      const close = () => {
        if (!open) return;
        open = false;
        clearInterval(heartbeat);
        upstream.controller.abort();
        controller.close();
      };
      heartbeat = setInterval(() => write(": ping\n\n"), HEARTBEAT_MS);

      const seen = new Set<string>();
      let costCents: number | undefined;
      const reservedCents = getAgent(metadata.agent)?.maxCostCents;
      // Replace the run's reserved cost with its real cost (once per session).
      const settle = () =>
        reservedCents !== undefined && metadata.month
          ? settleRun({ sessionId: id, invite: invite.name, month: metadata.month, reservedCents, costCents })
              .catch((err) => console.error("Failed to settle run cost", err))
          : Promise.resolve();
      // Returns true when the run is over.
      const handle = async (ev: Parameters<typeof toTranscriptEvents>[0]): Promise<boolean> => {
        if ("id" in ev && ev.id) {
          if (!seen.has(ev.id)) {
            seen.add(ev.id);
            // Nobody is watching to approve a paused tool call, so deny it.
            if (ev.type === "agent.tool_use" && ev.evaluated_permission === "ask") {
              await anthropic.beta.sessions.events
                .send(id, { events: [{ type: "user.tool_confirmation", tool_use_id: ev.id, result: "deny", deny_message: "No one is available to approve this call." }] })
                .catch((err) => console.error("Failed to deny tool call", err));
            }
            for (const out of toTranscriptEvents(ev)) {
              if (out.type === "usage") costCents = out.costCents;
              send(out);
            }
          }
          if (isTerminal(ev)) {
            await settle();
            return true;
          }
          return false;
        }
        toTranscriptEvents(ev).forEach(send); // live text previews carry no id
        return false;
      };

      try {
        for await (const ev of anthropic.beta.sessions.events.list(id)) {
          if (!ev.processed_at) continue; // still queued; the stream sends it later
          if (await handle(ev)) return close();
        }
        for await (const ev of upstream) {
          if (await handle(ev)) return close();
        }
        close(); // the stream ended quietly; the browser reconnects
      } catch (err) {
        if (!req.signal.aborted) console.error("Session stream failed", err);
        close();
      }
    },
    cancel() {
      clearInterval(heartbeat);
      upstream.controller.abort();
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
