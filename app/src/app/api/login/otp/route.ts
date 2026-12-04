import { NextResponse, type NextRequest } from "next/server";
import { OTP_CODE } from "@/data/users";
import { readJson, str } from "@/lib/api";
import { MSG } from "@/lib/messages";
import { OTP_PENDING_COOKIE, writeSession } from "@/lib/session";

/** POST /api/login/otp {code} — only after the password step for otp.user. */
export async function POST(request: NextRequest) {
  const pending = request.cookies.get(OTP_PENDING_COOKIE)?.value;
  if (pending !== "otp.user") {
    return NextResponse.json({ error: MSG.otpNotPending }, { status: 401 });
  }
  const body = await readJson(request);
  if (str(body.code) !== OTP_CODE) {
    return NextResponse.json({ error: MSG.invalidCode }, { status: 401 });
  }
  const response = NextResponse.json({ ok: true });
  writeSession(response, pending);
  return response;
}
