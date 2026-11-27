import Link from "next/link";
import { ArrowUpRight, Bookmark, Sparkles, TrendingUp } from "lucide-react";
import { MARKET_INDICES, POPULAR_SYMBOLS } from "@/lib/constants";
import { requireUser } from "@/lib/auth/session";
import { getWatchlist } from "@/lib/actions/watchlist.actions";
import { getBatchQuotes, getMarketNews } from "@/lib/services/finnhub.service";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { MarketOverview } from "@/components/stocks/market-overview";
import { NewsFeed } from "@/components/stocks/news-feed";
import { SparklineChart } from "@/components/charts/sparkline-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default async function DashboardPage() {
  const user = await requireUser();

  const indexSymbols = MARKET_INDICES.map((i) => i.symbol);
  const allSymbols = [...indexSymbols, ...POPULAR_SYMBOLS];

  const [quotesMap, marketNews, watchlistRes] = await Promise.all([
    getBatchQuotes(allSymbols).catch(() => new Map()),
    getMarketNews("general").catch(() => []),
    getWatchlist().catch(() => ({ success: false as const, error: "" })),
  ]);

  const indices = MARKET_INDICES.map((idx) => ({
    ...idx,
    quote: quotesMap.get(idx.symbol) ?? null,
  }));

  const movers = POPULAR_SYMBOLS.map((sym) => ({
    symbol: sym,
    quote: quotesMap.get(sym) ?? null,
  })).sort(
    (a, b) =>
      Math.abs(b.quote?.percentChange ?? 0) -
      Math.abs(a.quote?.percentChange ?? 0)
  );

  const watchlistItems = watchlistRes.success ? watchlistRes.data.slice(0, 5) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Welcome back, {user.name.split(" ")[0]}
          </h1>
          <p className="text-sm text-muted-foreground">
            Live equity snapshot, top movers, and AI-assisted market tracking.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/watchlist">View Watchlist</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/alerts">Manage Alerts</Link>
          </Button>
        </div>
      </div>

      <MarketOverview indices={indices} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4 text-primary" />
              Top Active Movers
            </CardTitle>
            <span className="text-xs text-muted-foreground">
              Click a ticker to inspect chart &amp; metrics
            </span>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-border/60">
              {movers.slice(0, 6).map(({ symbol, quote }) => {
                const up = (quote?.change ?? 0) >= 0;
                const spark = quote
                  ? [
                      quote.previousClose || quote.currentPrice,
                      quote.open || quote.currentPrice,
                      quote.low || quote.currentPrice,
                      quote.high || quote.currentPrice,
                      quote.currentPrice,
                    ]
                  : [];
                return (
                  <Link
                    key={symbol}
                    href={`/stocks/${symbol}`}
                    className="flex items-center justify-between py-3 transition-colors hover:bg-muted/30 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-16 font-mono text-sm font-bold text-foreground">
                        {symbol}
                      </span>
                      <SparklineChart values={spark} positive={up} />
                    </div>
                    <div className="flex items-center gap-4 text-right">
                      <span className="font-mono text-sm font-semibold">
                        {quote ? formatCurrency(quote.currentPrice) : "—"}
                      </span>
                      <span
                        className={`w-20 font-mono text-xs font-semibold ${
                          up ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {quote ? formatPercent(quote.percentChange) : "—"}
                      </span>
                      <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Bookmark className="h-4 w-4 text-primary" />
                Your Watchlist
              </CardTitle>
              <Link
                href="/watchlist"
                className="text-xs font-medium text-primary hover:underline"
              >
                View all
              </Link>
            </CardHeader>
            <CardContent>
              {watchlistItems.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No stocks tracked yet. Search with Ctrl+K to add tickers.
                </p>
              ) : (
                <div className="divide-y divide-border/60">
                  {watchlistItems.map((item) => {
                    const up = (item.quote?.change ?? 0) >= 0;
                    return (
                      <Link
                        key={item.id}
                        href={`/stocks/${item.symbol}`}
                        className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0 hover:text-primary"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-14 font-mono text-xs font-bold">
                            {item.symbol}
                          </span>
                          <SparklineChart
                            values={item.sparkline ?? []}
                            positive={up}
                            width={56}
                            height={20}
                          />
                        </div>
                        <div className="text-right">
                          <p className="font-mono text-xs font-semibold">
                            {item.quote
                              ? formatCurrency(item.quote.currentPrice)
                              : "—"}
                          </p>
                          <p
                            className={`font-mono text-[11px] ${
                              up ? "text-emerald-400" : "text-rose-400"
                            }`}
                          >
                            {item.quote
                              ? formatPercent(item.quote.percentChange)
                              : "—"}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-primary/30 bg-gradient-to-b from-primary/10 to-card">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="h-4 w-4 text-primary" />
                Today&apos;s Insight
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-zinc-300">
              <p>
                Focus industry:{" "}
                <span className="font-semibold text-foreground">
                  {user.preferredIndustry || "Technology"}
                </span>{" "}
                • Risk profile:{" "}
                <span className="font-semibold text-foreground">
                  {user.riskTolerance || "MODERATE"}
                </span>
                .
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Add tickers to your watchlist to unlock personalized Gemini
                daily market digests, earnings surprise alerts, and automated
                threshold notifications.
              </p>
              <Button asChild variant="secondary" size="sm" className="w-full">
                <Link href="/settings">Customize Digest Schedule</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <NewsFeed title="Latest Market News" articles={marketNews} />
    </div>
  );
}
