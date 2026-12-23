import type { AgentInfo } from "@/lib/agents";
import styles from "./LiveRun.module.css";

// Phase 6 plays recorded runs back here with the Transcript component.
export default function Replay({ agent }: { agent: AgentInfo }) {
  if (agent.replays.length === 0) {
    return (
      <div className={styles.box}>
        <p>A recorded run will appear here.</p>
      </div>
    );
  }
  return null;
}
