import Link from "next/link";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import type { StockQuote } from "@/types";
import { formatCurrency, formatPercent, formatTimestamp } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";

interface IndexItem {
  symbol: string;
  label: string;
  name: string;
  quote: StockQuote | null;
}

export function MarketOverview({ indices }: { indices: IndexItem[] }) {
  return (
    <section aria-labelledby="market-overview-heading" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2
          id="market-overview-heading"
          className="text-sm font-semibold uppercase tracking-wider text-muted-foreground"
        >
          Market Overview (ETF Proxies)
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {indices.map((item) => {
          const quote = item.quote;
          const up = (quote?.change ?? 0) >= 0;
          return (
            <Link key={item.symbol} href={`/stocks/${item.symbol}`}>
              <Card className="transition-colors hover:border-zinc-700">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">
                        {item.label}
                      </p>
                      <p className="font-mono text-sm font-semibold text-foreground">
                        {item.symbol}
                      </p>
                    </div>
                    {quote && (
                      <span
                        className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-xs font-medium ${
                          up
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-rose-500/15 text-rose-400"
                        }`}
                      >
                        {up ? (
                          <ArrowUpRight className="h-3 w-3" />
                        ) : (
                          <ArrowDownRight className="h-3 w-3" />
                        )}
                        {formatPercent(quote.percentChange)}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex items-baseline justify-between">
                    <span className="font-mono text-xl font-bold">
                      {quote ? formatCurrency(quote.currentPrice) : "—"}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {quote ? `as of ${formatTimestamp(quote.timestamp)}` : "Delayed / unavailable"}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
