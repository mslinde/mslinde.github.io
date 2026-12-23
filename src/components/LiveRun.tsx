import { cookies } from "next/headers";
import Link from "next/link";
import { INVITE_COOKIE, verifyInvite } from "@/lib/invites";
import styles from "./LiveRun.module.css";

// Reads the invite cookie, so it renders per request; the page around it
// stays prerendered. Render it inside <Suspense>.
export default async function LiveRun() {
  const invite = verifyInvite((await cookies()).get(INVITE_COOKIE)?.value);

  if (!invite) {
    return (
      <div className={styles.box}>
        <p>
          Running this agent live needs an invite.{" "}
          <Link href="/#contact">Ask Mark for an invite link.</Link>
        </p>
      </div>
    );
  }

  // Phase 4 replaces this with the run form, once the session API exists.
  return (
    <div className={styles.box}>
      <p>Live runs are coming soon.</p>
    </div>
  );
}

export function LiveRunFallback() {
  return (
    <div className={styles.box} aria-busy="true">
      <p>Checking access…</p>
    </div>
  );
}
