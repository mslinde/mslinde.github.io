// Makes an invite link for live agent runs.
//
//   npm run invite -- <name> [--days 30] [--site https://example.com]
//
// <name> identifies the invite in limits and session metadata (lowercase
// letters, digits, hyphens). Reads INVITE_SECRET from the environment or
// .env.local. To cancel one invite later, add its name to INVITE_DENYLIST.
import { existsSync } from "node:fs";
import { parseArgs } from "node:util";
import { createInviteCode } from "../src/lib/invite-code.ts";

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { days: { type: "string", default: "30" }, site: { type: "string" } },
});

if (!process.env.INVITE_SECRET && existsSync(".env.local")) process.loadEnvFile(".env.local");
const secret = process.env.INVITE_SECRET;
const name = positionals[0];
const days = Number(values.days);

if (!name || !Number.isFinite(days) || days <= 0) {
  console.error("Usage: npm run invite -- <name> [--days 30] [--site https://example.com]");
  process.exit(1);
}
if (!secret) {
  console.error("INVITE_SECRET isn't set (in the environment or .env.local).");
  process.exit(1);
}

const expires = new Date(Date.now() + days * 86_400_000);
try {
  const code = createInviteCode(name, expires, secret);
  const site = (values.site ?? process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  console.log(`${site}/?invite=${code}`);
  console.error(`Invite "${name}", valid until ${expires.toISOString().slice(0, 10)}.`);
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}
