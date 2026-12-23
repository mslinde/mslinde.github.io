// Invite codes for live agent runs. Visitors arrive with ?invite=<code>;
// proxy.ts validates it and stores it in this httpOnly cookie.
//
// Phase 5 adds HMAC-signed codes (INVITE_SECRET). Until then no invite is
// valid, so every visitor sees the "ask for an invite" message.

export const INVITE_COOKIE = "invite";

export type Invite = { name: string; expires: Date };

export function verifyInvite(code: string | undefined): Invite | null {
  void code;
  return null;
}
