import { NextRequest, NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth/session";
import { searchSymbols } from "@/lib/services/finnhub.service";
import { logger } from "@/lib/services/logger";
import { apiRateLimiter } from "@/lib/services/rate-limiter";
import { searchQuerySchema } from "@/lib/validators/stock";

export async function GET(request: NextRequest) {
  const user = await getApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limit = await apiRateLimiter.consume(`search:${user.id}`);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  const q = request.nextUrl.searchParams.get("q") ?? "";
  const parsed = searchQuerySchema.safeParse(q);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid search query" },
      { status: 400 }
    );
  }

  try {
    const results = await searchSymbols(parsed.data);
    return NextResponse.json(
      { results },
      {
        headers: {
          "Cache-Control": "private, s-maxage=300, stale-while-revalidate=60",
        },
      }
    );
  } catch (error) {
    logger.error("GET /api/stocks/search failed", { error });
    return NextResponse.json(
      { error: "Failed to search stocks" },
      { status: 502 }
    );
  }
}
