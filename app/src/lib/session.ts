/**
 * Practice session: a cookie holding base64url JSON {"u": username}.
 * Unsigned on purpose (no secrets on a practice site). Anything that does not
 * decode to a known practice user counts as logged out.
 */
import type { NextResponse } from "next/server";
import { findUser, type PracticeUserInfo } from "@/data/users";

export const SESSION_COOKIE = "pg_session";
/** Set after the password step for otp.user; cleared once the code is checked. */
export const OTP_PENDING_COOKIE = "pg_otp_pending";

const COOKIE_OPTIONS = { path: "/", httpOnly: true, sameSite: "lax" as const };

export function encodeSession(username: string): string {
  return Buffer.from(JSON.stringify({ u: username })).toString("base64url");
}

export function readSession(value: string | undefined): PracticeUserInfo | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
    const user = typeof parsed?.u === "string" ? findUser(parsed.u) : undefined;
    // locked.user can never hold a session.
    return user && user.username !== "locked.user" ? user : null;
  } catch {
    return null;
  }
}

export function writeSession(response: NextResponse, username: string) {
  response.cookies.set(SESSION_COOKIE, encodeSession(username), COOKIE_OPTIONS);
  response.cookies.set(OTP_PENDING_COOKIE, "", { ...COOKIE_OPTIONS, maxAge: 0 });
}

export function clearSession(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, "", { ...COOKIE_OPTIONS, maxAge: 0 });
  response.cookies.set(OTP_PENDING_COOKIE, "", { ...COOKIE_OPTIONS, maxAge: 0 });
}

export function markOtpPending(response: NextResponse, username: string) {
  response.cookies.set(OTP_PENDING_COOKIE, username, { ...COOKIE_OPTIONS, maxAge: 600 });
}
