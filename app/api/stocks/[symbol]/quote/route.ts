import { NextRequest, NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth/session";
import { getQuote } from "@/lib/services/finnhub.service";
import { logger } from "@/lib/services/logger";
import { apiRateLimiter } from "@/lib/services/rate-limiter";
import { symbolSchema } from "@/lib/validators/stock";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ symbol: string }> }
) {
  const user = await getApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limit = await apiRateLimiter.consume(`quote:${user.id}`);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  const { symbol: rawSymbol } = await context.params;
  const parsed = symbolSchema.safeParse(rawSymbol);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid symbol" },
      { status: 400 }
    );
  }

  try {
    const quote = await getQuote(parsed.data);
    return NextResponse.json(
      { quote },
      {
        headers: {
          "Cache-Control": "private, s-maxage=15, stale-while-revalidate=15",
        },
      }
    );
  } catch (error) {
    logger.error("GET /api/stocks/[symbol]/quote failed", {
      symbol: parsed.data,
      error,
    });
    return NextResponse.json(
      { error: "Failed to fetch quote" },
      { status: 502 }
    );
  }
}
