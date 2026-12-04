import { NextResponse, type NextRequest } from "next/server";
import { readJson } from "@/lib/api";
import { getNow } from "@/lib/clock";
import { isoDay } from "@/lib/format";
import { COOKIE } from "@/lib/prefs";
import { SIGNUP_REFERENCE, toSignupValues, validateSignup } from "@/lib/signup";

/** POST /api/signup — validates and pretends to create an account. Nothing is stored. */
export async function POST(request: NextRequest) {
  const values = toSignupValues(await readJson(request));
  const today = isoDay(getNow(request.cookies.get(COOKIE.now)?.value));
  const errors = validateSignup(values, today);
  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ errors }, { status: 422 });
  }
  return NextResponse.json({ ok: true, id: SIGNUP_REFERENCE }, { status: 201 });
}
