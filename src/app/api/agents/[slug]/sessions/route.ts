import { getAgent } from "@/lib/agents";
import { anthropic } from "@/lib/anthropic";
import { getInvite } from "@/lib/invites";
import { reserveRun } from "@/lib/limits";
import { lockIds } from "@/lib/lock";
import { isSameOrigin, jsonError, MAX_PROMPT_CHARS } from "@/lib/request";

// Starts a live run: creates a Managed Agents session with the visitor's
// prompt as its first event and returns the session ID. The browser then
// reads the run from /api/sessions/[id]/stream.
export async function POST(req: Request, ctx: RouteContext<"/api/agents/[slug]/sessions">) {
  if (!isSameOrigin(req)) return jsonError(403, "Cross-site request refused.");

  const agent = getAgent((await ctx.params).slug);
  if (!agent) return jsonError(404, "No such agent.");

  const invite = await getInvite();
  if (!invite) return jsonError(401, "Live runs need an invite.");

  const body = await req.json().catch(() => null);
  const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt) return jsonError(400, "Enter a prompt.");
  if (prompt.length > MAX_PROMPT_CHARS) {
    return jsonError(400, `Keep the prompt under ${MAX_PROMPT_CHARS} characters.`);
  }

  const reservation = await reserveRun(invite.name, agent);
  if (!reservation.ok) return jsonError(reservation.status, reservation.message);

  try {
    const { agentId, environmentId } = lockIds(agent);
    const session = await anthropic.beta.sessions.create({
      agent: agentId,
      environment_id: environmentId,
      title: `${agent.name} · ${invite.name}`,
      // The stream route checks these to make sure a visitor can only read
      // runs started with their own invite, and uses them to settle the cost.
      metadata: { site: "portfolio", agent: agent.slug, invite: invite.name, month: reservation.month },
      // Hard spending cap for this one run (US cents, as a string).
      budget: { type: "limit", max_list_cost: { amount: String(agent.maxCostCents), currency: "USD" } },
      async_tools: { type: "enabled" },
      initial_events: [{ type: "user.message", content: [{ type: "text", text: prompt }] }],
    });
    await reservation.attach(session.id);
    return Response.json({ sessionId: session.id }, { status: 201 });
  } catch (err) {
    await reservation.cancel().catch(() => {});
    console.error("Failed to start session", err);
    return jsonError(502, "Couldn't start the agent. Try again in a minute.");
  }
}
