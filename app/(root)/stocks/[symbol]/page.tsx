import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStockSnapshot } from "@/lib/actions/stock.actions";
import { isInWatchlist } from "@/lib/actions/watchlist.actions";
import { getCandles, rangeToCandleParams } from "@/lib/services/finnhub.service";
import { symbolSchema } from "@/lib/validators/stock";
import { StockDetailClient } from "@/components/stocks/stock-detail-client";
import { WatchlistToggleButton } from "@/components/stocks/stock-actions";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ symbol: string }>;
}): Promise<Metadata> {
  const { symbol } = await params;
  return {
    title: `${symbol.toUpperCase()} Stock Quote & Chart`,
  };
}

export default async function StockDetailPage({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const { symbol: rawSymbol } = await params;
  const parsed = symbolSchema.safeParse(rawSymbol);
  if (!parsed.success) {
    notFound();
  }

  const symbol = parsed.data;
  const [snapshotResult, watchlistResult] = await Promise.all([
    getStockSnapshot(symbol),
    isInWatchlist(symbol),
  ]);

  if (!snapshotResult.success) {
    notFound();
  }

  const { resolution, from, to } = rangeToCandleParams("1M");
  const candles = await getCandles(symbol, resolution, from, to).catch(() => ({
    symbol,
    resolution,
    points: [],
    source: "fallback" as const,
  }));

  const snapshot = snapshotResult.data;
  const inWatchlist = watchlistResult.success ? watchlistResult.data : false;

  return (
    <StockDetailClient
      symbol={snapshot.symbol}
      quote={snapshot.quote}
      profile={snapshot.profile}
      metrics={snapshot.metrics}
      candles={candles}
      recommendations={snapshot.recommendations}
      news={snapshot.news}
      earnings={snapshot.earnings}
      inWatchlist={inWatchlist}
      watchlistSlot={
        <WatchlistToggleButton
          symbol={snapshot.symbol}
          name={snapshot.profile.name}
          exchange={snapshot.profile.exchange}
          initialInWatchlist={inWatchlist}
        />
      }
      alertSlot={<></>}
    />
  );
}
