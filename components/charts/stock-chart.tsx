"use client";

import { useEffect, useRef, useState } from "react";
import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  createChart,
  type UTCTimestamp,
} from "lightweight-charts";
import { CandlestickChart, LineChart, Loader2 } from "lucide-react";
import { CHART_RANGES, type ChartRange } from "@/lib/constants";
import type { CandlePoint, StockCandles } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface StockChartProps {
  symbol: string;
  initialCandles: StockCandles;
  positiveTrend: boolean;
}

function normalizePoints(points: CandlePoint[]): CandlePoint[] {
  const seen = new Set<number>();
  return [...points]
    .sort((a, b) => a.time - b.time)
    .filter((p) => {
      if (seen.has(p.time)) return false;
      seen.add(p.time);
      return true;
    });
}

export function StockChart({
  symbol,
  initialCandles,
  positiveTrend,
}: StockChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState<ChartRange>("1M");
  const [mode, setMode] = useState<"line" | "candle">("line");
  const [candles, setCandles] = useState<StockCandles>(initialCandles);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRangeChange(nextRange: ChartRange) {
    setRange(nextRange);
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/stocks/${encodeURIComponent(symbol)}/candles?range=${nextRange}`
      );
      if (!res.ok) {
        throw new Error("Failed to load chart data");
      }
      const data = (await res.json()) as { candles: StockCandles };
      setCandles(data.candles);
    } catch {
      setError("Could not refresh chart data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const points = normalizePoints(candles.points);
    if (points.length === 0) return;

    const chart = createChart(el, {
      layout: {
        background: { type: ColorType.Solid, color: "#111115" },
        textColor: "#a1a1aa",
      },
      grid: {
        vertLines: { color: "rgba(39, 39, 42, 0.5)" },
        horzLines: { color: "rgba(39, 39, 42, 0.5)" },
      },
      rightPriceScale: {
        borderColor: "#27272a",
      },
      timeScale: {
        borderColor: "#27272a",
        timeVisible: range === "1D" || range === "1W",
      },
      width: el.clientWidth,
      height: 360,
    });

    if (mode === "candle") {
      const series = chart.addSeries(CandlestickSeries, {
        upColor: "#10b981",
        downColor: "#ef4444",
        borderVisible: false,
        wickUpColor: "#10b981",
        wickDownColor: "#ef4444",
      });
      series.setData(
        points.map((p) => ({
          time: p.time as UTCTimestamp,
          open: p.open,
          high: p.high,
          low: p.low,
          close: p.close,
        }))
      );
    } else {
      const lineColor = positiveTrend ? "#10b981" : "#ef4444";
      const series = chart.addSeries(AreaSeries, {
        lineColor,
        topColor: positiveTrend
          ? "rgba(16, 185, 129, 0.3)"
          : "rgba(239, 68, 68, 0.3)",
        bottomColor: "rgba(17, 17, 21, 0.0)",
        lineWidth: 2,
      });
      series.setData(
        points.map((p) => ({
          time: p.time as UTCTimestamp,
          value: p.close,
        }))
      );
    }

    chart.timeScale().fitContent();

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        chart.applyOptions({ width: entry.contentRect.width });
      }
    });
    resizeObserver.observe(el);

    return () => {
      resizeObserver.disconnect();
      chart.remove();
    };
  }, [candles, mode, positiveTrend, range]);

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <CardTitle className="text-base">Price Chart</CardTitle>
          {candles.source === "fallback" && (
            <Badge variant="outline" className="text-[11px] text-zinc-400">
              Quote-anchored series
            </Badge>
          )}
          {loading && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-border bg-muted/50 p-0.5">
            {CHART_RANGES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => handleRangeChange(r)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  range === r
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/50 p-0.5">
            <Button
              type="button"
              variant={mode === "line" ? "secondary" : "ghost"}
              size="sm"
              className="h-7 px-2"
              aria-label="Line chart"
              onClick={() => setMode("line")}
            >
              <LineChart className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant={mode === "candle" ? "secondary" : "ghost"}
              size="sm"
              className="h-7 px-2"
              aria-label="Candlestick chart"
              onClick={() => setMode("candle")}
            >
              <CandlestickChart className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {error && <p className="mb-2 text-xs text-destructive">{error}</p>}
        {candles.points.length === 0 ? (
          <div className="flex h-[360px] items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
            Chart data unavailable for {symbol}.
          </div>
        ) : (
          <div ref={containerRef} className="w-full overflow-hidden rounded-lg" />
        )}
      </CardContent>
    </Card>
  );
}
