import "server-only";
import { cookies } from "next/headers";

// Invite codes for live agent runs. Visitors arrive with ?invite=<code>;
// proxy.ts validates it and stores it in this httpOnly cookie.
//
// Phase 5 adds HMAC-signed codes (INVITE_SECRET). Until then no cookie is
// valid. For local testing only, `DEV_INVITE=1 npm run dev` treats every
// visitor as invited; it never applies outside `next dev`.

export const INVITE_COOKIE = "invite";

export type Invite = { name: string; expires: Date };

export function verifyInvite(code: string | undefined): Invite | null {
  void code;
  return null;
}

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
