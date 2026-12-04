import { NextResponse, type NextRequest } from "next/server";
import { dataContext } from "@/lib/api";

/** GET /api/accounts — the logged-in user's accounts. */
export async function GET(request: NextRequest) {
  const ctx = await dataContext(request);
  if (ctx instanceof NextResponse) return ctx;
  return NextResponse.json(ctx.skin.seed.accounts);
}
