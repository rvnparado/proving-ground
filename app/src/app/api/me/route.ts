import { NextResponse, type NextRequest } from "next/server";
import { MSG } from "@/lib/messages";
import { readSession, SESSION_COOKIE } from "@/lib/session";

/** GET /api/me — who is logged in. */
export async function GET(request: NextRequest) {
  const user = readSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: MSG.notLoggedIn }, { status: 401 });
  return NextResponse.json({ username: user.username, displayName: user.displayName });
}
