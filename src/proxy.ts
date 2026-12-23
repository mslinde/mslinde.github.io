import { NextResponse, type NextRequest } from "next/server";
import { agents } from "@/lib/agents";
import { INVITE_COOKIE, INVITE_ERROR_COOKIE, verifyInvite } from "@/lib/invite-code";

// Runs before matching requests:
// - ?invite=<code> on any page: store a valid code in an httpOnly cookie,
//   then redirect to the same URL without the code, so it doesn't stay in
//   the address bar or history.
// - /agents/<slug> for an unknown slug: a real 404. (The page itself can
//   only stream a not-found page with status 200.)
export function proxy(req: NextRequest) {
  const url = req.nextUrl;

  const code = url.searchParams.get("invite");
  if (code !== null) {
    const clean = url.clone();
    clean.searchParams.delete("invite");
    const res = NextResponse.redirect(clean);
    res.headers.set("Cache-Control", "no-store");
    const invite = verifyInvite(code);
    const secure = process.env.NODE_ENV === "production";
    if (invite) {
      res.cookies.set(INVITE_COOKIE, code, {
        httpOnly: true, secure, sameSite: "lax", path: "/", expires: invite.expires,
      });
      res.cookies.delete(INVITE_ERROR_COOKIE);
    } else {
      res.cookies.set(INVITE_ERROR_COOKIE, "1", { secure, sameSite: "lax", path: "/", maxAge: 600 });
    }
    return res;
  }

  const slug = url.pathname.match(/^\/agents\/([^/]+)\/?$/)?.[1];
  if (slug !== undefined && !agents.some((a) => a.slug === slug)) {
    // No route matches this path, so Next.js renders not-found.tsx with 404.
    return NextResponse.rewrite(new URL("/_unknown-agent", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/agents/:slug",
    { source: "/((?!_next/|api/|assets/).*)", has: [{ type: "query", key: "invite" }] },
  ],
};
