// The compact event format the site shows for an agent run. The stream route
// converts Managed Agents session events into these (dropping page contents
// and other bulk), live runs and recorded replays both render them, and
// reduceTranscript() folds them into what the Transcript component shows.
//
// Every event except text deltas carries the id of the session event it
// came from, so replaying history after a reconnect is harmless.

export type DoneReason = "end_turn" | "budget_reached" | "retries_exhausted" | "terminated";

export type Source = { title: string; url: string };

export type TranscriptEvent =
  | { type: "thinking"; id: string }
  | { type: "tool"; id: string; tool: string; detail: string }
  | { type: "tool_result"; id: string; toolId: string; ok: boolean; sources?: Source[] }
  | { type: "text_delta"; messageId: string; text: string }
  | { type: "message"; id: string; text: string }
  | { type: "usage"; id: string; costCents: number }
  | { type: "error"; id: string; message: string }
  | { type: "done"; id: string; reason: DoneReason };

export type ToolStep = {
  kind: "tool";
  id: string;
  tool: string;
  detail: string;
  status: "running" | "done" | "failed";
  sources?: Source[];
};
export type TextItem = { kind: "text"; id: string; text: string; final: boolean };

export type TranscriptState = {
  items: (ToolStep | TextItem)[];
  seen: string[];
  thinking: boolean;
  costCents?: number;
  errors: string[];
  done?: DoneReason;
};

export const emptyTranscript: TranscriptState = { items: [], seen: [], thinking: false, errors: [] };

export function reduceTranscript(state: TranscriptState, ev: TranscriptEvent): TranscriptState {
  if (ev.type === "text_delta") {
    const i = state.items.findIndex((it) => it.kind === "text" && it.id === ev.messageId);
    if (i === -1) {
      return { ...state, thinking: false, items: [...state.items, { kind: "text", id: ev.messageId, text: ev.text, final: false }] };
    }
    const item = state.items[i] as TextItem;
    if (item.final) return state;
    const items = state.items.slice();
    items[i] = { ...item, text: item.text + ev.text };
    return { ...state, items };
  }

  if (state.seen.includes(ev.id)) return state;
  const s: TranscriptState = { ...state, seen: [...state.seen, ev.id] };

  switch (ev.type) {
    case "thinking":
      return { ...s, thinking: !s.done };
    case "tool":
      return { ...s, thinking: false, items: [...s.items, { kind: "tool", id: ev.id, tool: ev.tool, detail: ev.detail, status: "running" }] };
    case "tool_result":
      return {
        ...s,
        items: s.items.map((it) =>
          it.kind === "tool" && it.id === ev.toolId
            ? { ...it, status: ev.ok ? "done" : "failed", sources: ev.sources }
            : it,
        ),
      };
    case "message": {
      const i = s.items.findIndex((it) => it.kind === "text" && it.id === ev.id);
      const item: TextItem = { kind: "text", id: ev.id, text: ev.text, final: true };
      const items = s.items.slice();
      if (i === -1) items.push(item);
      else items[i] = item;
      return { ...s, thinking: false, items };
    }
    case "usage":
      return { ...s, costCents: ev.costCents };
    case "error":
      return { ...s, errors: [...s.errors, ev.message] };
    case "done":
      return {
        ...s,
        thinking: false,
        done: ev.reason,
        items: s.items.map((it) => (it.kind === "tool" && it.status === "running" ? { ...it, status: "failed" } : it)),
      };
  }
}

/** A recorded run, as saved in content/replays/ by scripts/record-replay.ts. */
export type ReplayFile = {
  agent: string;
  /** ISO date the run happened. */
  recordedAt: string;
  prompt: string;
  /** Events with their time in ms from the start of the run. */
  events: { t: number; ev: TranscriptEvent }[];
};
