# CLAUDE.md

@AGENTS.md

## What this is
Mark Slinde's portfolio: Next.js 16 (App Router, TypeScript, CSS Modules) with a page per AI agent. Agents are Claude Managed Agents (beta). Visitors watch recorded runs; invited visitors run agents live. README.md covers usage; this file covers what to know when changing it.

**Status:** deployed on Vercel from `main` at https://mslinde-portfolio.vercel.app, kept private with `SITE_PRIVATE=1` (every page needs an invite) while the content is built out. GitHub Pages is off (it can't run this site). Don't make the site public, or suggest it, unless the user asks. The production invite secret is in `.env.production.local` (gitignored): read it inside `$(...)` when making invites, never print it.

Most content in `content/` is placeholder. Don't invent real content (bio, email, links); ask the user. Refer to Mark by name in content, prompts and messages, not with pronouns.

## Rules for actions with outside effects
- **Git:** the repo is public. Commit and push only when asked, and check the diff for secrets first. `main` is what Vercel will deploy. Repo-local identity: `mslinde <mslinde@users.noreply.github.com>`; pushes authenticate through the macOS Keychain. Commit messages end with the Co-Authored-By line from the session's attribution instructions.
- **Secrets:** never commit `.env*` files (except `.env.example`, which holds no values), never take keys or tokens through chat, never print `ant` credentials.
- **`ant apply`:** show the `--dry-run` output and apply only after the user says so. Never use `--force` or `--prune` without being asked. Commit the updated `claude-lock.json` with the agent change.
- **Live runs cost money** (hello about 2¢, research about 25¢). Say so before starting one, prefer hello for plumbing tests, and test UI changes against replays when possible. Don't delete or archive sessions.

## Commands
- `npm run dev` / `npm run build` / `npm start` / `npm run lint`; `npx tsc --noEmit` for types (run `npx next typegen` first after adding routes: route handlers use the generated `RouteContext` type).
- `DEV_INVITE=1 npm run dev`: every visitor is invited (dev only). Limits then use an in-memory store.
- `npm run invite -- <name> [--days N] [--site URL]`, `npm run record-replay -- <session_id> --name <name>`. Scripts are TypeScript run directly by Node, so their relative imports need `.ts` extensions and the files they import can't use `server-only` or path aliases.

## Architecture
- `content/*.ts`: site copy. `src/lib/agents.ts`: agent registry (slug, page text, lock-file keys, replays, per-run cap).
- `agents/*/agent.md`, `environments/*.yaml`, `claude-lock.json`: Managed Agents definitions and their IDs (written by `ant apply`).
- **Live run flow:** `RunForm` POSTs `/api/agents/[slug]/sessions` (invite, limits via `lib/limits.ts`, then `sessions.create` with a `budget` cap and metadata `{site, agent, invite, month}`). It then reads `/api/sessions/[id]/stream`, which checks the session's metadata matches the visitor's invite, opens the upstream stream first, replays history deduped by event ID, follows live events, denies tool calls waiting for approval, settles the run's cost on the terminal event, and sends SSE. The browser's `EventSource` reconnects; history replay makes that lossless.
- `lib/session-events.ts` converts upstream events to `TranscriptEvent` (`lib/transcript.ts`), dropping page contents. `Transcript` renders them for live runs and replays alike; `reduceTranscript` dedupes by id.
- **Invites:** `lib/invite-code.ts` (HMAC `name.expiry.sig`, no framework imports, used by `src/proxy.ts`, server code and the script). `proxy.ts` sets the httpOnly cookie, strips `?invite=`, gates every page behind an invite when `SITE_PRIVATE=1`, and returns real 404s for unknown `/agents/<slug>`.
- **Limits:** `lib/limits.ts` reserves a run's full cap against the month at start and settles the real cost when the stream sees the end; unwatched runs keep the reservation. Upstash in production; memory store in dev; refuses live runs in production without Upstash.
- **Theme:** inline pre-paint script in `layout.tsx`; three token blocks in `globals.css` (light, `prefers-color-scheme: dark` without `data-theme="light"`, and `data-theme="dark"`). Any token change touches all three.
- Pieces that work without JS: nav links, carousel (native scroll-snap), replays (prerendered finished run). Keep new behavior progressive.

## Next.js 16 gotchas met here
- `cacheComponents` is on: request data (`cookies()`) must be inside `<Suspense>`; no `Date.now()`/`new Date()` during render; file reads need `"use cache"` (see `lib/replays.ts`).
- `notFound()` in a streamed page returns status 200, hence the 404 in `proxy.ts`.
- Middleware is called `proxy` and runs on Node.js. Its `config.matcher` must be static.
- Lint requires `<Link>` for internal links to `/`.

## Verifying changes
- Lint, types and `npm run build` must pass. Check the dev server log for errors after loading pages.
- Browser checks: headless Chrome with the DevTools protocol (`--remote-debugging-port`), driven by a Node script. Headless enforces a ~500px minimum width; smooth scrolling doesn't run, so emulate reduced motion to test scroll positions.
- `npm start` locally loads `.env.production.local` (the production invite secret), which overrides `.env.local`. To test invites against a local production build, start it with `INVITE_SECRET="$(grep '^INVITE_SECRET=' .env.local | cut -d= -f2-)" npm start`.
- Do test edits on a copy in the scratchpad, never in the repo. Turbopack won't follow a symlinked `node_modules`: clone it with `cp -c -R`.
