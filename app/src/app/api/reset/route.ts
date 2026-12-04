import { NextResponse } from "next/server";
import { COOKIE } from "@/lib/prefs";

/** POST /api/reset — restore practice state: clears the clock, motion and niche cookies. */
export async function POST() {
  const response = NextResponse.json({ ok: true });
  for (const name of [COOKIE.now, COOKIE.motion, COOKIE.niche]) {
    response.cookies.set(name, "", { path: "/", maxAge: 0 });
  }
  return response;
}
