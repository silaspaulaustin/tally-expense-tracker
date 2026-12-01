/** Pages only for signed-out visitors. Signed-in users are sent to the dashboard. */
const GUEST_ONLY = ["/login", "/signup", "/forgot-password"];

/** Reachable by anyone: email-link handlers and the setup help page. */
const PUBLIC_PREFIXES = ["/auth/", "/setup-required"];

export type RouteDecision = "allow" | "to-login" | "to-home";

/** Decides what to do with a request, given the path and whether someone is signed in. */
export function routeAccess(pathname: string, signedIn: boolean): RouteDecision {
  if (PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(p))) return "allow";
  if (GUEST_ONLY.includes(pathname)) return signedIn ? "to-home" : "allow";
  return signedIn ? "allow" : "to-login";
}

/** Only allows same-site relative paths, so a crafted ?next= can't send users to another site. */
export function safeNext(value: unknown, fallback = "/"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
