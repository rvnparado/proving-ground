import { NextResponse } from "next/server";
import { findUser, PRACTICE_PASSWORD } from "@/data/users";
import { readJson, str } from "@/lib/api";
import { MSG } from "@/lib/messages";
import { markOtpPending, writeSession } from "@/lib/session";

/** POST /api/login {username, password} */
export async function POST(request: Request) {
  const body = await readJson(request);
  const user = findUser(str(body.username));
  if (!user || body.password !== PRACTICE_PASSWORD) {
    return NextResponse.json({ error: MSG.wrongCredentials }, { status: 401 });
  }
  if (user.username === "locked.user") {
    return NextResponse.json({ error: MSG.locked }, { status: 403 });
  }
  if (user.username === "otp.user") {
    const response = NextResponse.json({ otpRequired: true });
    markOtpPending(response, user.username);
    return response;
  }
  const response = NextResponse.json({ ok: true });
  writeSession(response, user.username);
  return response;
}
