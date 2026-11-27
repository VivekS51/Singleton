import type { CandlePoint, StockCandles, StockQuote } from "@/types";
import { logger } from "@/lib/services/logger";

export interface CandleQuery {
  symbol: string;
  resolution: string;
  from: number;
  to: number;
}

export interface CandleProvider {
  readonly name: string;
  getCandles(query: CandleQuery): Promise<StockCandles | null>;
}

/**
 * Generates deterministic OHLCV candles anchored to the current quote when an
 * upstream candle endpoint is plan-restricted (e.g. Finnhub free tier 403 on
 * `/stock/candle`). Marked clearly with `source: "fallback"` so callers and UI
 * know the series is a fallback approximation rather than raw historical ticks.
 */
export class QuoteAnchoredFallbackCandleProvider implements CandleProvider {
  readonly name = "quote-anchored-fallback";

  constructor(private readonly fetchQuote: (symbol: string) => Promise<StockQuote>) {}

  async getCandles(query: CandleQuery): Promise<StockCandles | null> {
    try {
      const quote = await this.fetchQuote(query.symbol);
      const anchorClose = quote.currentPrice || quote.previousClose;
      if (!anchorClose || anchorClose <= 0) {
        return null;
      }

      const spanSeconds = Math.max(query.to - query.from, 3600);
      const bucketCount = 48;
      const step = Math.floor(spanSeconds / bucketCount);

      const startPrice = quote.previousClose > 0 ? quote.previousClose : anchorClose;
      const points: CandlePoint[] = [];

      // Deterministic pseudo-random walk seeded from symbol + resolution
      let seed = 0;
      for (const ch of `${query.symbol}:${query.resolution}`) {
        seed = (seed * 31 + ch.charCodeAt(0)) % 100000;
      }

      let prevClose = startPrice;
      for (let i = 0; i < bucketCount; i++) {
        const progress = (i + 1) / bucketCount;
        const target = startPrice + (anchorClose - startPrice) * progress;
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        const jitter = ((seed / 4294967296) - 0.5) * 0.015 * anchorClose;

        const open = prevClose;
        const close =
          i === bucketCount - 1
            ? anchorClose
            : Math.max(0.01, Number((target + jitter).toFixed(2)));
        const high = Number((Math.max(open, close) * 1.004).toFixed(2));
        const low = Number((Math.min(open, close) * 0.996).toFixed(2));
        const time = query.from + i * step;

        points.push({
          time,
          open: Number(open.toFixed(2)),
          high,
          low,
          close,
          volume: Math.round(100_000 + (seed % 500_000)),
        });
        prevClose = close;
      }

      return {
        symbol: query.symbol,
        resolution: query.resolution,
        points,
        source: "fallback",
      };
    } catch (error) {
      logger.warn("Fallback candle provider failed", {
        symbol: query.symbol,
        error,
      });
      return null;
    }
  }
}
