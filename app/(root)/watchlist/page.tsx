import type { Metadata } from "next";
import { getWatchlist } from "@/lib/actions/watchlist.actions";
import { WatchlistClient } from "@/components/stocks/watchlist-client";

export const metadata: Metadata = {
  title: "Watchlist",
};

export default async function WatchlistPage() {
  const result = await getWatchlist();
  const items = result.success ? result.data : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Watchlist</h1>
        <p className="text-sm text-muted-foreground">
          Monitor live quotes, sector exposure, and daily performance for your
          tracked tickers.
        </p>
      </div>

      {!result.success && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          {result.error}
        </div>
      )}

      <WatchlistClient initialItems={items} />
    </div>
  );
}
