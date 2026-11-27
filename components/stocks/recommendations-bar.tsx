import type { RecommendationTrend } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function RecommendationsBar({
  trends,
}: {
  trends: RecommendationTrend[];
}) {
  const latest = trends[0];
  if (!latest) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Analyst Consensus</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            No analyst recommendation trends available.
          </p>
        </CardContent>
      </Card>
    );
  }

  const total =
    latest.strongBuy +
      latest.buy +
      latest.hold +
      latest.sell +
      latest.strongSell || 1;

  const buckets = [
    { label: "Strong Buy", count: latest.strongBuy, color: "bg-emerald-500" },
    { label: "Buy", count: latest.buy, color: "bg-emerald-400/75" },
    { label: "Hold", count: latest.hold, color: "bg-amber-400" },
    { label: "Sell", count: latest.sell, color: "bg-rose-400/80" },
    { label: "Strong Sell", count: latest.strongSell, color: "bg-rose-500" },
  ];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-base">Analyst Consensus</CardTitle>
        <span className="text-xs text-muted-foreground">
          Period: {latest.period}
        </span>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
          {buckets.map((bucket) => {
            const pct = (bucket.count / total) * 100;
            if (pct <= 0) return null;
            return (
              <div
                key={bucket.label}
                style={{ width: `${pct}%` }}
                className={bucket.color}
                title={`${bucket.label}: ${bucket.count}`}
              />
            );
          })}
        </div>

        <div className="grid grid-cols-5 gap-2 text-center">
          {buckets.map((bucket) => (
            <div key={bucket.label} className="space-y-0.5">
              <p className="font-mono text-sm font-semibold">{bucket.count}</p>
              <p className="text-[11px] text-muted-foreground">{bucket.label}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
