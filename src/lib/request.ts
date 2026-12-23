import "server-only";

export const MAX_PROMPT_CHARS = 500;

/** Rejects cross-site requests: a browser sends Origin on POSTs and fetches. */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // same-origin GETs and non-browser clients
  try {
    return new URL(origin).host === new URL(req.url).host;
  } catch {
    return false;
  }
}

export function jsonError(status: number, message: string): Response {
  return Response.json({ error: message }, { status });
}
