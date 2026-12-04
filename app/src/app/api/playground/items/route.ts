import { NextResponse, type NextRequest } from "next/server";
import { clampDelay, sleep } from "@/lib/delay";
import { PLAYGROUND } from "@/lib/playground";

/** GET /api/playground/items?delay=1500 — answers after the (clamped) delay. */
export async function GET(request: NextRequest) {
  const delay = clampDelay(request.nextUrl.searchParams.get("delay"), PLAYGROUND.loadDelayMs);
  await sleep(delay);
  return NextResponse.json(PLAYGROUND.items, { headers: { "X-Applied-Delay": String(delay) } });
}
