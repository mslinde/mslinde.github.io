import Link from "next/link";
import type { AgentInfo } from "@/lib/agents";
import { getInvite, inviteLinkFailed } from "@/lib/invites";
import RunForm from "./RunForm";
import styles from "./LiveRun.module.css";

// Reads the invite cookie, so it renders per request; the page around it
// stays prerendered. Render it inside <Suspense>.
export default async function LiveRun({ agent }: { agent: AgentInfo }) {
  const invite = await getInvite();

  if (!invite) {
    const failed = await inviteLinkFailed();
    return (
      <div className={styles.box}>
        <p>
          {failed ? "That invite link has expired or isn't valid. " : "Running this agent live needs an invite. "}
          <Link href="/#contact">{failed ? "Ask Mark for a new one." : "Ask Mark for an invite link."}</Link>
        </p>
      </div>
    );
  }

  return <RunForm slug={agent.slug} examples={agent.examplePrompts} capCents={agent.maxCostCents} />;
}

export function LiveRunFallback() {
  return (
    <div className={styles.box} aria-busy="true">
      <p>Checking access…</p>
    </div>
  );
}
