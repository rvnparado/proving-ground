import { NextResponse, type NextRequest } from "next/server";
import { datedTransactions } from "@/data/fintech";
import { dataContext } from "@/lib/api";

const MAX = 8;

/** GET /api/transactions?limit=8 — newest first, dates relative to the practice clock. */
export async function GET(request: NextRequest) {
  const ctx = await dataContext(request);
  if (ctx instanceof NextResponse) return ctx;
  const raw = Number.parseInt(request.nextUrl.searchParams.get("limit") ?? "", 10);
  const limit = Number.isNaN(raw) || raw < 1 ? MAX : Math.min(raw, MAX);
  return NextResponse.json(datedTransactions(ctx.skin.seed, ctx.now, limit));
}
