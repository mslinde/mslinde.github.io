import "server-only";
import lockFile from "../../claude-lock.json";
import type { AgentInfo } from "./agents";

// Resource IDs written by `ant apply`. A missing key means the agent or its
// environment hasn't been applied yet.
const resources = lockFile.resources as Record<string, { id: string } | undefined>;

export function lockIds(agent: AgentInfo): { agentId: string; environmentId: string } {
  const agentRes = resources[agent.lock.agent];
  const envRes = resources[agent.lock.environment];
  if (!agentRes || !envRes) {
    throw new Error(`"${agent.slug}" is not in claude-lock.json; run ant apply`);
  }
  return { agentId: agentRes.id, environmentId: envRes.id };
}
