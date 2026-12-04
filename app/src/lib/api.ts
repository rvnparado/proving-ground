import { NextResponse, type NextRequest } from "next/server";
import type { PracticeUserInfo } from "@/data/users";
import { getNow } from "./clock";
import { MSG } from "./messages";
import { COOKIE, readNiche } from "./prefs";
import { readSession, SESSION_COOKIE } from "./session";
import { getSkin } from "@/niches";
import type { Skin } from "@/niches/types";

/** Small helpers shared by the route handlers. */
export async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const body = await request.json();
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}


export interface DataContext {
  user: PracticeUserInfo;
  skin: Skin;
  now: Date;
}

/**
 * For data routes: resolves the logged-in user, skin and practice clock,
 * or returns the 401 response to send.
 */
export async function dataContext(request: NextRequest): Promise<DataContext | NextResponse> {
  const user = readSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: MSG.notLoggedIn }, { status: 401 });
  return {
    user,
    skin: getSkin(readNiche(request.cookies.get(COOKIE.niche)?.value)),
    now: getNow(request.cookies.get(COOKIE.now)?.value),
  };
}
