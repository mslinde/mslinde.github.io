import "server-only";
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
  // Read the cookie first in every case: it marks the caller as per-request,
  // so Next.js never bakes an invite decision into a prerendered page.
  const code = (await cookies()).get(INVITE_COOKIE)?.value;
  if (process.env.NODE_ENV === "development" && process.env.DEV_INVITE === "1") {
    return { name: "dev", expires: new Date(8.64e15) }; // a fixed date: no clock reads in render
  }
  return verifyInvite(code);
}

/** True when the visitor's last invite link was expired or invalid. */
export async function inviteLinkFailed(): Promise<boolean> {
  return (await cookies()).has(INVITE_ERROR_COOKIE);
}
