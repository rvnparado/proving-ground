import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, PERSISTED_PARAMS, validateParam } from "@/lib/prefs";

/**
 * Copies the practice params ?niche, ?now and ?motion into cookies, so they
 * survive clicks to other pages. Invalid values are ignored.
 *
 * The cookie is written to the incoming request as well as the response, so
 * the page rendered for this same request already sees the new value.
 */
export function proxy(request: NextRequest) {
  const updates: [string, string][] = [];
  for (const name of PERSISTED_PARAMS) {
    const value = validateParam(name, request.nextUrl.searchParams.get(name));
    if (value) updates.push([COOKIE[name], value]);
  }
  if (updates.length === 0) return NextResponse.next();

  for (const [cookieName, value] of updates) request.cookies.set(cookieName, value);
  const response = NextResponse.next({ request: { headers: request.headers } });
  for (const [cookieName, value] of updates) {
    response.cookies.set(cookieName, value, { path: "/", sameSite: "lax" });
  }
  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|woff2?)$).*)"],
};
