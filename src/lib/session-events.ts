// Plain mapping code with no secrets: the stream route uses it, and so does
// scripts/record-replay.ts, which Node runs directly.
import type {
  BetaManagedAgentsSessionEvent,
  BetaManagedAgentsStreamSessionEvents,
} from "@anthropic-ai/sdk/resources/beta/sessions/events";
import type { DoneReason, Source, TranscriptEvent } from "./transcript";

type UpstreamEvent = BetaManagedAgentsSessionEvent | BetaManagedAgentsStreamSessionEvents;

const MAX_SOURCES = 5;

// Fields are read defensively: the API can add event types and fields.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loose = any;

function sourcesOf(content: Loose): Source[] | undefined {
  if (!Array.isArray(content)) return undefined;
  const out: Source[] = [];
  for (const block of content) {
    const url = typeof block?.source === "string" ? block.source : undefined;
    if (url && /^https?:\/\//.test(url)) out.push({ title: String(block.title ?? url), url });
    if (out.length === MAX_SOURCES) break;
  }
  return out.length ? out : undefined;
}

/** Converts one session event into the events the browser sees (often none). */
export function toTranscriptEvents(ev: UpstreamEvent): TranscriptEvent[] {
  const e = ev as Loose;
  switch (e.type) {
    case "event_delta": {
      const text = e.delta?.content?.type === "text" ? e.delta.content.text : "";
      return text ? [{ type: "text_delta", messageId: e.event_id, text }] : [];
    }
    case "agent.thinking":
      return [{ type: "thinking", id: e.id }];
    case "agent.tool_use": {
      const detail =
        e.name === "web_search" ? String(e.input?.query ?? "") :
        e.name === "web_fetch" ? String(e.input?.url ?? "") : "";
      return [{ type: "tool", id: e.id, tool: String(e.name), detail }];
    }
    case "agent.tool_result":
      return [{
        type: "tool_result",
        id: e.id,
        toolId: e.tool_use_id,
        ok: !e.is_error,
        sources: e.is_error ? undefined : sourcesOf(e.content),
      }];
    case "agent.message": {
      const text = (e.content ?? [])
        .filter((b: Loose) => b.type === "text")
        .map((b: Loose) => b.text)
        .join("");
      return text ? [{ type: "message", id: e.id, text }] : [];
    }
    case "session.usage": {
      const amount = Number(e.usage?.list_cost?.amount);
      return Number.isFinite(amount) ? [{ type: "usage", id: e.id, costCents: amount }] : [];
    }
    case "session.error":
      return [{ type: "error", id: e.id, message: "The agent hit an error and may retry." }];
    case "session.status_idle": {
      const out: TranscriptEvent[] = [];
      if (e.stop_details?.type === "refusal") {
        out.push({ type: "error", id: `${e.id}:refusal`, message: "The agent declined this request." });
      }
      const reason = e.stop_reason?.type;
      if (reason && reason !== "requires_action") {
        const known: DoneReason[] = ["end_turn", "budget_reached", "retries_exhausted"];
        out.push({ type: "done", id: e.id, reason: known.includes(reason) ? reason : "end_turn" });
      }
      return out;
    }
    case "session.status_terminated":
      return [{ type: "done", id: e.id, reason: "terminated" }];
    default:
      return [];
  }
}

/** True when this event ends the run (the idle-break gate). */
export function isTerminal(ev: UpstreamEvent): boolean {
  const e = ev as Loose;
  if (e.type === "session.status_terminated") return true;
  return e.type === "session.status_idle" && e.stop_reason?.type !== "requires_action";
}
