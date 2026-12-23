import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { INVITE_COOKIE, INVITE_ERROR_COOKIE, verifyInvite, type Invite } from "./invite-code";

// Visitors arrive with ?invite=<code>; proxy.ts checks it and stores it in
// an httpOnly cookie. Every request re-checks the cookie, so expiry, the
// denylist and a new secret take effect at once.
//
// For local testing only, `DEV_INVITE=1 npm run dev` treats every visitor
// as invited; it never applies outside `next dev`.

export type { Invite };

/** The current visitor's invite, or null. Reads request cookies. */
export async function getInvite(): Promise<Invite | null> {
  const code = (await cookies()).get(INVITE_COOKIE)?.value;
  // Checking expiry reads the clock; io() marks what follows as per-request,
  // so Next.js never bakes an invite decision into a prerendered page.
  await io();
  if (process.env.NODE_ENV === "development" && process.env.DEV_INVITE === "1") {
    return { name: "dev", expires: new Date(Date.now() + 86_400_000) };
  }
  return verifyInvite(code);
}

/** True when the visitor's last invite link was expired or invalid. */
export async function inviteLinkFailed(): Promise<boolean> {
  return (await cookies()).has(INVITE_ERROR_COOKIE);
}
