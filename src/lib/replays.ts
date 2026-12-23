import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { ReplayFile } from "./transcript";

/** Reads content/replays/<name>.json (at build time for prerendered pages). */
export async function loadReplay(name: string): Promise<ReplayFile> {
  "use cache";
  if (!/^[a-z0-9-]+$/.test(name)) throw new Error(`Bad replay name: ${name}`);
  const file = path.join(process.cwd(), "content", "replays", `${name}.json`);
  return JSON.parse(await readFile(file, "utf8")) as ReplayFile;
}
