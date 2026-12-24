import { NextResponse, type NextRequest } from "next/server";
import { agents } from "@/lib/agents";
import { INVITE_COOKIE, INVITE_ERROR_COOKIE, verifyInvite } from "@/lib/invite-code";

// Runs before matching requests:
// - ?invite=<code> on any page: store a valid code in an httpOnly cookie,
//   then redirect to the same URL without the code, so it doesn't stay in
//   the address bar or history.
// - SITE_PRIVATE=1: every page needs a valid invite cookie; everyone else
//   gets a short "not public yet" page that search engines won't index.
//   Delete the setting (and redeploy) to make the site public.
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

  if (process.env.SITE_PRIVATE === "1" && !verifyInvite(req.cookies.get(INVITE_COOKIE)?.value)) {
    return new NextResponse(PRIVATE_PAGE, {
      status: 401,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  const slug = url.pathname.match(/^\/agents\/([^/]+)\/?$/)?.[1];
  if (slug !== undefined && !agents.some((a) => a.slug === slug)) {
    // No route matches this path, so Next.js renders not-found.tsx with 404.
    return NextResponse.rewrite(new URL("/_unknown-agent", req.url));
  }

  return NextResponse.next();
}

// Every path except Next.js build files and the API (which checks invites
// itself). The matcher must be static, so the private-site check can't
// narrow it; for a public site the proxy just passes most requests through.
export const config = {
  matcher: ["/((?!_next/static/|_next/image|api/).*)"],
};

const PRIVATE_PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Not public yet</title>
<style>
  :root { color-scheme: light dark; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center;
    font: 17px/1.6 system-ui, -apple-system, "Segoe UI", sans-serif;
    background: Canvas; color: CanvasText; }
  main { max-width: 32rem; padding: 2rem; text-align: center; }
  h1 { font-size: 1.6rem; margin: 0 0 0.5rem; }
  p { margin: 0; opacity: 0.75; }
</style>
</head>
<body>
<main>
  <h1>This site isn't public yet</h1>
  <p>If you were sent an invite link, open it to see the site.</p>
</main>
</body>
</html>
`;
