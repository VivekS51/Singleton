"use client";

import { ArrowDownRight, ArrowUpRight, BellPlus, BookmarkCheck, BookmarkPlus } from "lucide-react";
import type {
  CompanyMetrics,
  CompanyProfile,
  EarningsSurprise,
  NewsArticle,
  RecommendationTrend,
  SentimentLabel,
  StockCandles,
  StockQuote,
} from "@/types";
import { formatCurrency, formatPercent, formatTimestamp } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StockChart } from "@/components/charts/stock-chart";
import { StockMetrics } from "@/components/stocks/stock-metrics";
import { RecommendationsBar } from "@/components/stocks/recommendations-bar";
import { NewsFeed } from "@/components/stocks/news-feed";

interface StockDetailClientProps {
  symbol: string;
  quote: StockQuote;
  profile: CompanyProfile;
  metrics: CompanyMetrics;
  candles: StockCandles;
  recommendations: RecommendationTrend[];
  news: NewsArticle[];
  earnings: EarningsSurprise[];
  inWatchlist?: boolean;
  aiSentiment?: SentimentLabel | null;
  aiSummary?: string | null;
  watchlistSlot?: React.ReactNode;
  alertSlot?: React.ReactNode;
}

export function StockDetailClient({
  symbol,
  quote,
  profile,
  metrics,
  candles,
  recommendations,
  news,
  earnings,
  inWatchlist = false,
  aiSentiment,
  aiSummary,
  watchlistSlot,
  alertSlot,
}: StockDetailClientProps) {
  const up = quote.change >= 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-mono text-2xl font-bold tracking-tight">
              {symbol}
            </h1>
            <Badge variant="outline">{profile.exchange || "US"}</Badge>
            {profile.finnhubIndustry && (
              <Badge variant="secondary">{profile.finnhubIndustry}</Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">{profile.name}</p>
        </div>

        <div className="flex flex-col items-start gap-3 sm:items-end">
          <div className="flex items-baseline gap-3">
            <span className="font-mono text-3xl font-bold">
              {formatCurrency(quote.currentPrice)}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-sm font-semibold ${
                up
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "bg-rose-500/15 text-rose-400"
              }`}
            >
              {up ? (
                <ArrowUpRight className="h-4 w-4" />
              ) : (
                <ArrowDownRight className="h-4 w-4" />
              )}
              {quote.change >= 0 ? "+" : ""}
              {quote.change.toFixed(2)} ({formatPercent(quote.percentChange)})
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Delayed quote • as of {formatTimestamp(quote.timestamp)}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {watchlistSlot ?? (
              <Button variant="outline" size="sm" disabled>
                {inWatchlist ? (
                  <>
                    <BookmarkCheck className="h-4 w-4" />
                    In Watchlist
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="h-4 w-4" />
                    Add to Watchlist
                  </>
                )}
              </Button>
            )}
            {alertSlot ?? (
              <Button size="sm" disabled>
                <BellPlus className="h-4 w-4" />
                Create Alert
              </Button>
            )}
          </div>
        </div>
      </div>

      <StockChart
        symbol={symbol}
        initialCandles={candles}
        positiveTrend={up}
      />

      {aiSummary && (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-primary">
              AI News Pulse
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-zinc-200">{aiSummary}</p>
          </CardContent>
        </Card>
      )}

      <StockMetrics profile={profile} metrics={metrics} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <RecommendationsBar trends={recommendations} />

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Earnings History</CardTitle>
          </CardHeader>
          <CardContent>
            {earnings.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No historical EPS surprise data available.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Period</TableHead>
                    <TableHead>Estimate</TableHead>
                    <TableHead>Actual</TableHead>
                    <TableHead>Surprise</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {earnings.slice(0, 4).map((row) => (
                    <TableRow key={row.period}>
                      <TableCell className="font-mono text-xs">
                        Q{row.quarter} {row.year}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {formatCurrency(row.estimate)}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {formatCurrency(row.actual)}
                      </TableCell>
                      <TableCell
                        className={`font-mono text-xs font-medium ${
                          (row.surprisePercent ?? 0) >= 0
                            ? "text-emerald-400"
                            : "text-rose-400"
                        }`}
                      >
                        {formatPercent(row.surprisePercent)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <NewsFeed
        title={`${symbol} News`}
        articles={news}
        sentimentBadge={aiSentiment}
      />
    </div>
  );
}
