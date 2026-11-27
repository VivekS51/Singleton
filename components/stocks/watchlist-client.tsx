"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowUpDown, BellPlus, BookmarkX, Search } from "lucide-react";
import type { WatchlistItemDTO } from "@/types";
import { removeFromWatchlist } from "@/lib/actions/watchlist.actions";
import { formatCurrency, formatMarketCap, formatPercent } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SparklineChart } from "@/components/charts/sparkline-chart";

type SortField = "symbol" | "price" | "change" | "marketCap";

export function WatchlistClient({
  initialItems,
}: {
  initialItems: WatchlistItemDTO[];
}) {
  const [items, setItems] = useState(initialItems);
  const [search, setSearch] = useState("");
  const [industryFilter, setIndustryFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<SortField>("symbol");
  const [sortAsc, setSortAsc] = useState(true);
  const [pendingSymbol, setPendingSymbol] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const industries = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      if (item.industry) set.add(item.industry);
    }
    return ["ALL", ...Array.from(set).sort()];
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (industryFilter !== "ALL" && item.industry !== industryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.symbol.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      let cmp = 0;
      switch (sortBy) {
        case "symbol":
          cmp = a.symbol.localeCompare(b.symbol);
          break;
        case "price":
          cmp = (a.quote?.currentPrice ?? 0) - (b.quote?.currentPrice ?? 0);
          break;
        case "change":
          cmp = (a.quote?.percentChange ?? 0) - (b.quote?.percentChange ?? 0);
          break;
        case "marketCap":
          cmp = (a.marketCap ?? 0) - (b.marketCap ?? 0);
          break;
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [items, search, industryFilter, sortBy, sortAsc]);

  function toggleSort(field: SortField) {
    if (sortBy === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortBy(field);
      setSortAsc(field === "symbol");
    }
  }

  function handleRemove(symbol: string) {
    setPendingSymbol(symbol);
    startTransition(async () => {
      const res = await removeFromWatchlist(symbol);
      if (res.success) {
        setItems((prev) => prev.filter((item) => item.symbol !== symbol));
      }
      setPendingSymbol(null);
    });
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-base">
          Tracked Stocks ({items.length}/50)
        </CardTitle>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter ticker or name..."
              aria-label="Filter watchlist"
              className="pl-8 sm:w-52"
            />
          </div>
          <Select
            value={industryFilter}
            onChange={(e) => setIndustryFilter(e.target.value)}
            aria-label="Filter by industry"
            className="sm:w-48"
          >
            {industries.map((ind) => (
              <option key={ind} value={ind}>
                {ind === "ALL" ? "All Industries" : ind}
              </option>
            ))}
          </Select>
        </div>
      </CardHeader>

      <CardContent>
        {items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border py-12 text-center">
            <p className="text-sm font-medium text-foreground">
              Your watchlist is empty
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Press Ctrl+K / Cmd+K to search for any stock and add it here.
            </p>
            <Button asChild variant="outline" size="sm" className="mt-4">
              <Link href="/stocks/AAPL">Explore AAPL</Link>
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No watchlist stocks match your current filters.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <button
                    type="button"
                    onClick={() => toggleSort("symbol")}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    Symbol
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead>Industry</TableHead>
                <TableHead>Trend</TableHead>
                <TableHead>
                  <button
                    type="button"
                    onClick={() => toggleSort("price")}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    Price
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead>
                  <button
                    type="button"
                    onClick={() => toggleSort("change")}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    Day Change
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead>
                  <button
                    type="button"
                    onClick={() => toggleSort("marketCap")}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    Market Cap
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((item) => {
                const up = (item.quote?.change ?? 0) >= 0;
                return (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Link
                        href={`/stocks/${item.symbol}`}
                        className="group block"
                      >
                        <span className="font-mono font-semibold text-foreground group-hover:text-primary">
                          {item.symbol}
                        </span>
                        <p className="max-w-[180px] truncate text-xs text-muted-foreground">
                          {item.name}
                        </p>
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {item.industry || "General"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <SparklineChart
                        values={item.sparkline ?? []}
                        positive={up}
                        width={72}
                        height={24}
                      />
                    </TableCell>
                    <TableCell className="font-mono font-medium">
                      {item.quote
                        ? formatCurrency(item.quote.currentPrice)
                        : "—"}
                    </TableCell>
                    <TableCell
                      className={`font-mono text-xs font-semibold ${
                        up ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {item.quote
                        ? formatPercent(item.quote.percentChange)
                        : "—"}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {formatMarketCap(item.marketCap)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          asChild
                          variant="ghost"
                          size="icon"
                          aria-label={`Create alert for ${item.symbol}`}
                        >
                          <Link href={`/alerts?symbol=${item.symbol}`}>
                            <BellPlus className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={pendingSymbol === item.symbol}
                          onClick={() => handleRemove(item.symbol)}
                          aria-label={`Remove ${item.symbol} from watchlist`}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <BookmarkX className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
