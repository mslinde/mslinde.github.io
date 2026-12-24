# Portfolio site

Mark Slinde's portfolio: a Next.js site with a page for each AI agent Mark
has built. Anyone can watch a recorded run of each agent; people with an
invite link can run them live. The agents are
[Claude Managed Agents](https://platform.claude.com/docs/en/managed-agents/overview),
which Anthropic hosts.

## Running it locally
Needs Node.js 22.18 or later.

```sh
npm install
npm run dev            # http://localhost:3000
```

Live runs need Anthropic credentials: `ant auth login`, or set
`ANTHROPIC_API_KEY` ([ant CLI](https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart)).
`DEV_INVITE=1 npm run dev` treats you as invited, so you can try them
without an invite link. Live runs cost money; recorded runs don't.

Other commands: `npm run lint`, `npm run build`, `npm start` (serves the build).

## Editing content
Most text is still placeholder. Edit these files:

| What | Where |
|---|---|
| Name, tagline, about text, skills, email, social links, resume link | `content/site.ts` |
| Projects | `content/projects.ts` |
| Experience timeline | `content/experience.ts` |
| Agents (descriptions, example prompts, cost caps) | `src/lib/agents.ts` |
| Images (headshot, project images, social preview) | `public/assets/img/` |
| Browser-tab icon | `src/app/icon.svg` |
| Colors | tokens at the top of `src/app/globals.css` (light, then two dark-mode blocks) |

Put a resume at `public/assets/resume.pdf`, or remove `resume` from `content/site.ts`.

## Agents
Each agent is a file in `agents/<name>/agent.md` (model, tools, system
prompt) plus an environment in `environments/`. They're synced to your
Anthropic Console with the `ant` CLI, which records their IDs in
`claude-lock.json`:

```sh
ant apply --dry-run agents/*/agent.md environments/*.yaml   # preview
ant apply agents/*/agent.md environments/*.yaml             # apply
```

**To add an agent:** add its `agent.md` and environment, run `ant apply`,
add an entry to `src/lib/agents.ts`, then record a replay (below).

**Recorded runs (replays):** start a live run of the agent, then
`npm run record-replay -- <session_id> --name <agent>-2` saves it to
`content/replays/`. Add the name to the front of that agent's `replays` in
`src/lib/agents.ts`; the first one is shown. A replay keeps only what a
visitor saw, not session IDs or invite names.

## Invites and limits
- **Make an invite:** `npm run invite -- acme --days 30 --site https://your-site`
  prints a link. Opening it stores the invite in a cookie. The name ("acme")
  shows up in limits and in the Console's session list.
- **Cancel one invite:** add its name to `INVITE_DENYLIST`. **Cancel all:**
  change `INVITE_SECRET`.
- **Limits:** one run at a time and `LIVE_RUNS_PER_DAY` (5) runs per invite
  per day, and `MONTHLY_SPEND_CAP_CENTS` ($25) across everyone. Each run
  also has its own cap ($1.00 research, $0.25 hello), and the Console
  workspace spend limit is the final backstop.
- The limits are stored in Upstash Redis. Without it, production refuses
  live runs (recorded runs still work).

All settings are listed in `.env.example`.

## Keeping the site private
Set `SITE_PRIVATE` to `1` in Vercel (Settings → Environment Variables) and
redeploy. Every page then needs an invite: open your own invite link to see
the site, and everyone else gets a "not public yet" page. To go public,
delete the setting and redeploy.

## Deploying (Vercel)
1. Import this GitHub repo into Vercel (framework: Next.js) from `main`.
2. In the project's settings, add `ANTHROPIC_API_KEY` (a key from the
   Console workspace the agents live in), a new `INVITE_SECRET` and
   `SITE_URL`.
3. Add Upstash Redis from Vercel's Marketplace (Storage) and connect it to
   the project; it sets the Redis settings for you.
4. Redeploy. Every push to `main` then deploys.

GitHub Pages can't run this site (it needs a server) and is turned off.
