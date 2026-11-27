"use server";

import { requireUser } from "@/lib/auth/session";
import {
  getCompanyNews,
  getCompanyProfile,
  getEarningsSurprises,
  getMetrics,
  getQuote,
  getRecommendations,
  searchSymbols,
} from "@/lib/services/finnhub.service";
import { logger } from "@/lib/services/logger";
import { searchQuerySchema, symbolSchema } from "@/lib/validators/stock";
import type {
  ActionResult,
  CompanyMetrics,
  CompanyProfile,
  EarningsSurprise,
  NewsArticle,
  RecommendationTrend,
  StockQuote,
  StockSearchResult,
} from "@/types";

export async function searchStocks(
  query: string
): Promise<ActionResult<StockSearchResult[]>> {
  await requireUser();
  const parsed = searchQuerySchema.safeParse(query);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Invalid search query",
    };
  }

  try {
    const results = await searchSymbols(parsed.data);
    return { success: true, data: results };
  } catch (error) {
    logger.error("searchStocks action failed", { error });
    return { success: false, error: "Failed to search stocks" };
  }
}

export interface StockSnapshot {
  symbol: string;
  quote: StockQuote;
  profile: CompanyProfile;
  metrics: CompanyMetrics;
  recommendations: RecommendationTrend[];
  news: NewsArticle[];
  earnings: EarningsSurprise[];
}

export async function getStockSnapshot(
  rawSymbol: string
): Promise<ActionResult<StockSnapshot>> {
  await requireUser();
  const parsed = symbolSchema.safeParse(rawSymbol);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Invalid ticker symbol",
    };
  }

  const symbol = parsed.data;
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const to = now.toISOString().slice(0, 10);
  const from = thirtyDaysAgo.toISOString().slice(0, 10);

  try {
    const [quote, profile, metrics, recommendations, news, earnings] =
      await Promise.all([
        getQuote(symbol),
        getCompanyProfile(symbol),
        getMetrics(symbol),
        getRecommendations(symbol).catch(() => []),
        getCompanyNews(symbol, from, to).catch(() => []),
        getEarningsSurprises(symbol).catch(() => []),
      ]);

    return {
      success: true,
      data: {
        symbol,
        quote,
        profile,
        metrics,
        recommendations,
        news,
        earnings,
      },
    };
  } catch (error) {
    logger.error("getStockSnapshot action failed", { symbol, error });
    return {
      success: false,
      error: `Unable to load market data for ${symbol}`,
    };
  }
}
