import pLimit from "p-limit";
import { z } from "zod";
import { CACHE_TTL_MS, MAX_SEARCH_RESULTS, type ChartRange } from "@/lib/constants";
import { getEnv } from "@/lib/env";
import { getOrSetCache } from "@/lib/services/cache";
import {
  QuoteAnchoredFallbackCandleProvider,
  type CandleProvider,
} from "@/lib/services/candle-provider";
import { logger } from "@/lib/services/logger";
import { normalizeSymbol } from "@/lib/utils";
import {
  finnhubCandleSchema,
  finnhubCompanyProfileSchema,
  finnhubEarningsCalendarSchema,
  finnhubEarningsSurpriseSchema,
  finnhubMetricsSchema,
  finnhubNewsArraySchema,
  finnhubQuoteSchema,
  finnhubRecommendationSchema,
  finnhubSearchSchema,
} from "@/lib/validators/finnhub";
import type {
  CompanyMetrics,
  CompanyProfile,
  EarningsCalendarItem,
  EarningsSurprise,
  NewsArticle,
  RecommendationTrend,
  StockCandles,
  StockQuote,
  StockSearchResult,
} from "@/types";

const FINNHUB_BASE_URL = "https://finnhub.io/api/v1";
const quoteBatchLimit = pLimit(5);

export class FinnhubError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly endpoint?: string
  ) {
    super(message);
    this.name = "FinnhubError";
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchFinnhub<TSchema extends z.ZodTypeAny>(
  endpoint: string,
  params: Record<string, string | number>,
  schema: TSchema
): Promise<z.infer<TSchema>> {
  const { FINNHUB_API_KEY } = getEnv();
  const url = new URL(`${FINNHUB_BASE_URL}${endpoint}`);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }

  const maxRetries = 3;
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url.toString(), {
        headers: {
          "X-Finnhub-Token": FINNHUB_API_KEY,
        },
        cache: "no-store",
      });

      if (response.status === 429 && attempt < maxRetries) {
        const baseDelay = 400 * Math.pow(2, attempt);
        const jitter = Math.floor(Math.random() * 250);
        logger.warn("Finnhub rate limit hit, retrying", {
          endpoint,
          attempt: attempt + 1,
        });
        await sleep(baseDelay + jitter);
        continue;
      }

      if (!response.ok) {
        throw new FinnhubError(
          `Finnhub request failed with HTTP ${response.status}`,
          response.status,
          endpoint
        );
      }

      const json: unknown = await response.json();
      const parsed = schema.safeParse(json);
      if (!parsed.success) {
        logger.error("Finnhub response validation failed", {
          endpoint,
          issues: parsed.error.issues,
        });
        throw new FinnhubError(
          `Invalid Finnhub response shape for ${endpoint}`,
          response.status,
          endpoint
        );
      }

      return parsed.data;
    } catch (error) {
      lastError = error;
      if (error instanceof FinnhubError) {
        if (error.status !== 429 || attempt >= maxRetries) {
          throw error;
        }
      } else if (attempt >= maxRetries) {
        throw new FinnhubError(
          `Finnhub network error on ${endpoint}: ${
            error instanceof Error ? error.message : "Unknown error"
          }`,
          undefined,
          endpoint
        );
      }
      await sleep(300 * Math.pow(2, attempt));
    }
  }

  throw lastError instanceof FinnhubError
    ? lastError
    : new FinnhubError(`Finnhub request exhausted retries on ${endpoint}`);
}

export function parseFinnhubSearch(raw: unknown): StockSearchResult[] {
  const parsed = finnhubSearchSchema.safeParse(raw);
  if (!parsed.success) {
    throw new FinnhubError("Invalid Finnhub search payload", undefined, "/search");
  }
  return parsed.data.result
    .filter((item) => Boolean(item.symbol) && !item.symbol.includes(":"))
    .slice(0, MAX_SEARCH_RESULTS)
    .map((item) => ({
      symbol: normalizeSymbol(item.symbol),
      description: item.description || item.displaySymbol || item.symbol,
      displaySymbol: item.displaySymbol || item.symbol,
      type: item.type || "Common Stock",
    }));
}

export function parseFinnhubQuote(symbol: string, raw: unknown): StockQuote {
  const parsed = finnhubQuoteSchema.safeParse(raw);
  if (!parsed.success) {
    throw new FinnhubError("Invalid Finnhub quote payload", undefined, "/quote");
  }
  const d = parsed.data;
  return {
    symbol: normalizeSymbol(symbol),
    currentPrice: d.c,
    change: d.d ?? Number((d.c - d.pc).toFixed(2)),
    percentChange:
      d.dp ?? (d.pc > 0 ? Number((((d.c - d.pc) / d.pc) * 100).toFixed(2)) : 0),
    high: d.h,
    low: d.l,
    open: d.o,
    previousClose: d.pc,
    timestamp: d.t || Math.floor(Date.now() / 1000),
  };
}

export function parseFinnhubCandles(
  symbol: string,
  resolution: string,
  raw: unknown
): StockCandles | null {
  const parsed = finnhubCandleSchema.safeParse(raw);
  if (!parsed.success) {
    throw new FinnhubError(
      "Invalid Finnhub candle payload",
      undefined,
      "/stock/candle"
    );
  }
  if (parsed.data.s !== "ok" || parsed.data.t.length === 0) {
    return null;
  }

  const { t, o, h, l, c, v } = parsed.data;
  const count = Math.min(t.length, o.length, h.length, l.length, c.length);
  const points = [];
  for (let i = 0; i < count; i++) {
    const time = t[i];
    const open = o[i];
    const high = h[i];
    const low = l[i];
    const close = c[i];
    if (
      time === undefined ||
      open === undefined ||
      high === undefined ||
      low === undefined ||
      close === undefined
    ) {
      continue;
    }
    points.push({
      time,
      open,
      high,
      low,
      close,
      volume: v[i] ?? 0,
    });
  }

  return {
    symbol: normalizeSymbol(symbol),
    resolution,
    points,
    source: "finnhub",
  };
}

export function rangeToCandleParams(range: ChartRange): {
  resolution: string;
  from: number;
  to: number;
} {
  const to = Math.floor(Date.now() / 1000);
  const day = 24 * 60 * 60;
  switch (range) {
    case "1D":
      return { resolution: "15", from: to - 2 * day, to };
    case "1W":
      return { resolution: "60", from: to - 7 * day, to };
    case "1M":
      return { resolution: "D", from: to - 30 * day, to };
    case "3M":
      return { resolution: "D", from: to - 90 * day, to };
    case "1Y":
      return { resolution: "D", from: to - 365 * day, to };
    case "5Y":
      return { resolution: "W", from: to - 5 * 365 * day, to };
  }
}

export async function searchSymbols(query: string): Promise<StockSearchResult[]> {
  const cleaned = query.trim();
  if (!cleaned) return [];

  return getOrSetCache(
    `finnhub:search:${cleaned.toLowerCase()}`,
    CACHE_TTL_MS.SEARCH,
    async () => {
      const data = await fetchFinnhub(
        "/search",
        { q: cleaned },
        finnhubSearchSchema
      );
      return parseFinnhubSearch(data);
    }
  );
}

export async function getQuote(symbol: string): Promise<StockQuote> {
  const normalized = normalizeSymbol(symbol);
  return getOrSetCache(`finnhub:quote:${normalized}`, CACHE_TTL_MS.QUOTE, async () => {
    const data = await fetchFinnhub(
      "/quote",
      { symbol: normalized },
      finnhubQuoteSchema
    );
    return parseFinnhubQuote(normalized, data);
  });
}

export async function getBatchQuotes(
  symbols: string[]
): Promise<Map<string, StockQuote>> {
  const unique = Array.from(new Set(symbols.map(normalizeSymbol).filter(Boolean)));
  const results = await Promise.all(
    unique.map((sym) =>
      quoteBatchLimit(async () => {
        try {
          const quote = await getQuote(sym);
          return [sym, quote] as const;
        } catch (error) {
          logger.warn("Batch quote fetch failed", { symbol: sym, error });
          return null;
        }
      })
    )
  );

  const map = new Map<string, StockQuote>();
  for (const entry of results) {
    if (entry) {
      map.set(entry[0], entry[1]);
    }
  }
  return map;
}

const fallbackCandleProvider: CandleProvider =
  new QuoteAnchoredFallbackCandleProvider(getQuote);

export async function getCandles(
  symbol: string,
  resolution: string,
  from: number,
  to: number
): Promise<StockCandles> {
  const normalized = normalizeSymbol(symbol);
  const cacheKey = `finnhub:candles:${normalized}:${resolution}:${Math.floor(from / 300)}:${Math.floor(to / 300)}`;

  return getOrSetCache(cacheKey, CACHE_TTL_MS.CANDLES, async () => {
    try {
      const raw = await fetchFinnhub(
        "/stock/candle",
        { symbol: normalized, resolution, from, to },
        finnhubCandleSchema
      );
      const parsed = parseFinnhubCandles(normalized, resolution, raw);
      if (parsed && parsed.points.length > 0) {
        return parsed;
      }
    } catch (error) {
      // Finnhub free plans may return HTTP 403 on /stock/candle. Fall back cleanly.
      logger.warn("Primary Finnhub candles unavailable, invoking CANDLE_PROVIDER fallback", {
        symbol: normalized,
        error,
      });
    }

    const fallback = await fallbackCandleProvider.getCandles({
      symbol: normalized,
      resolution,
      from,
      to,
    });

    if (fallback) {
      return fallback;
    }

    return {
      symbol: normalized,
      resolution,
      points: [],
      source: "fallback",
    };
  });
}

export async function getCompanyProfile(
  symbol: string
): Promise<CompanyProfile> {
  const normalized = normalizeSymbol(symbol);
  return getOrSetCache(
    `finnhub:profile:${normalized}`,
    CACHE_TTL_MS.PROFILE,
    async () => {
      const data = await fetchFinnhub(
        "/stock/profile2",
        { symbol: normalized },
        finnhubCompanyProfileSchema
      );
      return {
        symbol: normalizeSymbol(data.ticker || normalized),
        name: data.name || normalized,
        exchange: data.exchange || "US",
        finnhubIndustry: data.finnhubIndustry || "General",
        country: data.country || "US",
        currency: data.currency || "USD",
        marketCapitalization: data.marketCapitalization || 0,
        shareOutstanding: data.shareOutstanding || 0,
        logo: data.logo || "",
        weburl: data.weburl || "",
        ipo: data.ipo || "",
      };
    }
  );
}

export async function getMetrics(symbol: string): Promise<CompanyMetrics> {
  const normalized = normalizeSymbol(symbol);
  return getOrSetCache(
    `finnhub:metrics:${normalized}`,
    CACHE_TTL_MS.METRICS,
    async () => {
      const data = await fetchFinnhub(
        "/stock/metric",
        { symbol: normalized, metric: "all" },
        finnhubMetricsSchema
      );
      const m = data.metric;
      return {
        peBasicExclExtraTTM: m.peBasicExclExtraTTM ?? null,
        epsBasicExclExtraItemsTTM: m.epsBasicExclExtraItemsTTM ?? null,
        week52High: m["52WeekHigh"] ?? null,
        week52Low: m["52WeekLow"] ?? null,
        marketCapitalization: m.marketCapitalization ?? null,
        beta: m.beta ?? null,
        dividendYieldIndicatedAnnual: m.dividendYieldIndicatedAnnual ?? null,
        avgVolume10Day: m["10DayAverageTradingVolume"] ?? null,
      };
    }
  );
}

export async function getCompanyNews(
  symbol: string,
  from: string,
  to: string
): Promise<NewsArticle[]> {
  const normalized = normalizeSymbol(symbol);
  return getOrSetCache(
    `finnhub:company-news:${normalized}:${from}:${to}`,
    CACHE_TTL_MS.NEWS,
    async () => {
      const data = await fetchFinnhub(
        "/company-news",
        { symbol: normalized, from, to },
        finnhubNewsArraySchema
      );
      return data.slice(0, 20);
    }
  );
}

export async function getMarketNews(
  category: "general" | "forex" | "crypto" | "merger" = "general"
): Promise<NewsArticle[]> {
  return getOrSetCache(
    `finnhub:market-news:${category}`,
    CACHE_TTL_MS.NEWS,
    async () => {
      const data = await fetchFinnhub(
        "/news",
        { category },
        finnhubNewsArraySchema
      );
      return data.slice(0, 20);
    }
  );
}

export async function getRecommendations(
  symbol: string
): Promise<RecommendationTrend[]> {
  const normalized = normalizeSymbol(symbol);
  return getOrSetCache(
    `finnhub:rec:${normalized}`,
    CACHE_TTL_MS.RECOMMENDATIONS,
    async () => {
      return fetchFinnhub(
        "/stock/recommendation",
        { symbol: normalized },
        finnhubRecommendationSchema
      );
    }
  );
}

export async function getEarningsCalendar(
  from: string,
  to: string
): Promise<EarningsCalendarItem[]> {
  return getOrSetCache(
    `finnhub:earnings-cal:${from}:${to}`,
    CACHE_TTL_MS.EARNINGS,
    async () => {
      const data = await fetchFinnhub(
        "/calendar/earnings",
        { from, to },
        finnhubEarningsCalendarSchema
      );
      return data.earningsCalendar.map((item) => ({
        date: item.date,
        epsActual: item.epsActual ?? null,
        epsEstimate: item.epsEstimate ?? null,
        hour: item.hour || "",
        quarter: item.quarter ?? null,
        revenueActual: item.revenueActual ?? null,
        revenueEstimate: item.revenueEstimate ?? null,
        symbol: normalizeSymbol(item.symbol),
        year: item.year ?? null,
      }));
    }
  );
}

export async function getEarningsSurprises(
  symbol: string
): Promise<EarningsSurprise[]> {
  const normalized = normalizeSymbol(symbol);
  return getOrSetCache(
    `finnhub:earnings-surprises:${normalized}`,
    CACHE_TTL_MS.EARNINGS,
    async () => {
      const data = await fetchFinnhub(
        "/stock/earnings",
        { symbol: normalized },
        finnhubEarningsSurpriseSchema
      );
      return data.map((item) => ({
        actual: item.actual ?? null,
        estimate: item.estimate ?? null,
        period: item.period,
        quarter: item.quarter,
        surprise: item.surprise ?? null,
        surprisePercent: item.surprisePercent ?? null,
        symbol: normalizeSymbol(item.symbol),
        year: item.year,
      }));
    }
  );
}
