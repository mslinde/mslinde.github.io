// Saves a finished live run as a replay that anyone can watch.
//
//   npm run record-replay -- <session_id> [--name research-1]
//
// Converts the session's events to the same compact format the live view
// uses (see src/lib/session-events.ts), so the file holds only what a
// visitor saw: the prompt, searches, source titles and links, the answer
// and the cost. Session IDs, invite names, metadata and page contents are
// left out. Writes content/replays/<name>.json; then add <name> to the
// agent's `replays` in src/lib/agents.ts. Uses your `ant auth login`
// sign-in or ANTHROPIC_API_KEY.
import Anthropic from "@anthropic-ai/sdk";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { toTranscriptEvents } from "../src/lib/session-events.ts";
import type { ReplayFile } from "../src/lib/transcript.ts";

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { name: { type: "string" }, force: { type: "boolean", default: false } },
});
const sessionId = positionals[0];
if (!sessionId?.startsWith("sesn_")) {
  console.error("Usage: npm run record-replay -- <session_id> [--name research-1] [--force]");
  process.exit(1);
}

const client = new Anthropic();
const session = await client.beta.sessions.retrieve(sessionId);
const agent = session.metadata?.agent;
if (!agent) {
  console.error("That session wasn't started by this site (no agent in its metadata).");
  process.exit(1);
}

let prompt = "";
let start: number | undefined;
const events: ReplayFile["events"] = [];
for await (const e of client.beta.sessions.events.list(sessionId)) {
  if (!e.processed_at) continue;
  const at = Date.parse(e.processed_at);
  start ??= at;
  if (e.type === "user.message") {
    if (prompt) {
      console.error("Only single-turn runs can be recorded.");
      process.exit(1);
    }
    prompt = e.content.map((b) => ("text" in b ? b.text : "")).join("");
  }
  for (const ev of toTranscriptEvents(e)) events.push({ t: at - start, ev });
}

const done = events.findLast((x) => x.ev.type === "done")?.ev;
if (!done || done.type !== "done" || done.reason !== "end_turn") {
  console.error(`The run didn't finish normally (${done && done.type === "done" ? done.reason : "still going"}).`);
  process.exit(1);
}

const replay: ReplayFile = {
  agent,
  recordedAt: new Date(start ?? Date.now()).toISOString().slice(0, 10),
  prompt,
  events,
};
const name = values.name ?? `${agent}-${new Date().toISOString().slice(0, 10)}`;
if (!/^[a-z0-9-]+$/.test(name)) {
  console.error("Use lowercase letters, digits and hyphens for --name.");
  process.exit(1);
}
mkdirSync("content/replays", { recursive: true });
const file = `content/replays/${name}.json`;
if (existsSync(file) && !values.force) {
  console.error(`${file} already exists. Pass --force to replace it.`);
  process.exit(1);
}
writeFileSync(file, JSON.stringify(replay, null, 1) + "\n");
console.log(`Saved ${file}: ${events.length} events over ${Math.round((events.at(-1)?.t ?? 0) / 1000)}s.`);
console.log(`Add "${name}" to the "${agent}" agent's replays in src/lib/agents.ts.`);
