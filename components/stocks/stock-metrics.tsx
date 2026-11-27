import type { CompanyMetrics, CompanyProfile } from "@/types";
import { formatCurrency, formatMarketCap, formatNumber } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface StockMetricsProps {
  profile: CompanyProfile;
  metrics: CompanyMetrics;
}

export function StockMetrics({ profile, metrics }: StockMetricsProps) {
  const marketCap = metrics.marketCapitalization ?? profile.marketCapitalization;

  const items = [
    { label: "Market Cap", value: formatMarketCap(marketCap) },
    { label: "P/E (TTM)", value: formatNumber(metrics.peBasicExclExtraTTM) },
    { label: "EPS (TTM)", value: formatCurrency(metrics.epsBasicExclExtraItemsTTM) },
    { label: "52W High", value: formatCurrency(metrics.week52High) },
    { label: "52W Low", value: formatCurrency(metrics.week52Low) },
    { label: "Beta", value: formatNumber(metrics.beta) },
    {
      label: "Dividend Yield",
      value:
        metrics.dividendYieldIndicatedAnnual !== null
          ? `${metrics.dividendYieldIndicatedAnnual.toFixed(2)}%`
          : "—",
    },
    {
      label: "10D Avg Vol (M)",
      value: formatNumber(metrics.avgVolume10Day),
    },
  ];

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Key Metrics</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {items.map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-border/60 bg-muted/30 p-3"
            >
              <dt className="text-xs text-muted-foreground">{item.label}</dt>
              <dd className="mt-1 font-mono text-sm font-semibold text-foreground">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
