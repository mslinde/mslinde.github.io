import type { AgentInfo } from "@/lib/agents";
import { loadReplay } from "@/lib/replays";
import ReplayPlayer from "./ReplayPlayer";
import styles from "./LiveRun.module.css";

// The newest recorded run of this agent. Read from content/replays/ when
// the page is built, so it needs no invite, API key or network.
export default async function Replay({ agent }: { agent: AgentInfo }) {
  const name = agent.replays[0];
  if (!name) {
    return (
      <div className={styles.box}>
        <p>A recorded run will appear here.</p>
      </div>
    );
  }
  return <ReplayPlayer replay={await loadReplay(name)} />;
}
