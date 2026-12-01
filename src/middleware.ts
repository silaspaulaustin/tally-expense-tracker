import { NextResponse, type NextRequest } from "next/server";
import { routeAccess } from "@/lib/auth/routes";
import { MissingEnvError } from "@/lib/supabase/env";
import { updateSession } from "@/lib/supabase/middleware";

const SETUP_PATH = "/setup-required";

/** Keeps any refreshed session cookies when we answer with a redirect instead. */
function redirectKeepingCookies(url: URL, from: NextResponse): NextResponse {
  const redirect = NextResponse.redirect(url);
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  let session: Awaited<ReturnType<typeof updateSession>>;
  try {
    session = await updateSession(request);
  } catch (e) {
    if (e instanceof MissingEnvError) {
      return pathname === SETUP_PATH
        ? NextResponse.next()
        : NextResponse.rewrite(new URL(SETUP_PATH, request.url));
    }
    throw e;
  }

  const decision = routeAccess(pathname, session.user !== null);
  if (decision === "to-login") {
    const url = new URL("/login", request.url);
    if (pathname !== "/") url.searchParams.set("next", pathname + search);
    return redirectKeepingCookies(url, session.response);
  }
  if (decision === "to-home") {
    return redirectKeepingCookies(new URL("/", request.url), session.response);
  }
  return session.response;
}

export const config = {
  // Everything except static files and images.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
