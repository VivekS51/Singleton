import { NextRequest, NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth/session";
import {
  getCandles,
  rangeToCandleParams,
} from "@/lib/services/finnhub.service";
import { logger } from "@/lib/services/logger";
import { apiRateLimiter } from "@/lib/services/rate-limiter";
import { chartRangeSchema, symbolSchema } from "@/lib/validators/stock";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ symbol: string }> }
) {
  const user = await getApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limit = await apiRateLimiter.consume(`candles:${user.id}`);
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
  const parsedSymbol = symbolSchema.safeParse(rawSymbol);
  if (!parsedSymbol.success) {
    return NextResponse.json(
      { error: parsedSymbol.error.issues[0]?.message ?? "Invalid symbol" },
      { status: 400 }
    );
  }

  const rawRange = request.nextUrl.searchParams.get("range") ?? "1M";
  const parsedRange = chartRangeSchema.safeParse(rawRange);
  if (!parsedRange.success) {
    return NextResponse.json(
      { error: "Range must be one of 1D, 1W, 1M, 3M, 1Y, 5Y" },
      { status: 400 }
    );
  }

  try {
    const { resolution, from, to } = rangeToCandleParams(parsedRange.data);
    const candles = await getCandles(parsedSymbol.data, resolution, from, to);
    return NextResponse.json(
      { candles },
      {
        headers: {
          "Cache-Control": "private, s-maxage=60, stale-while-revalidate=60",
        },
      }
    );
  } catch (error) {
    logger.error("GET /api/stocks/[symbol]/candles failed", {
      symbol: parsedSymbol.data,
      error,
    });
    return NextResponse.json(
      { error: "Failed to fetch candles" },
      { status: 502 }
    );
  }
}
