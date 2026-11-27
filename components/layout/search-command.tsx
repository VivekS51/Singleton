"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search, TrendingUp } from "lucide-react";
import { POPULAR_SYMBOLS } from "@/lib/constants";
import type { StockSearchResult } from "@/types";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export function SearchCommand({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<StockSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery("");
      setResults([]);
      setError(null);
      setActiveIndex(0);
    }
  }, [open]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setError(null);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/stocks/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          throw new Error("Search request failed");
        }
        const json = (await res.json()) as { results?: StockSearchResult[] };
        setResults(json.results ?? []);
        setActiveIndex(0);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError("Unable to fetch search results");
        }
      } finally {
        setLoading(false);
      }
    }, 280);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function selectSymbol(symbol: string) {
    onOpenChange(false);
    router.push(`/stocks/${encodeURIComponent(symbol)}`);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (results.length === 0) {
      if (e.key === "Enter" && query.trim()) {
        e.preventDefault();
        selectSymbol(query.trim().toUpperCase());
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = results[activeIndex];
      if (target) {
        selectSymbol(target.symbol);
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <div className="space-y-3 pr-6">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search symbol or company (e.g., AAPL, NVDA)..."
            aria-label="Search stocks"
            className="border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
          />
          {loading && (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          )}
        </div>

        {error && <p className="text-xs text-destructive">{error}</p>}

        {!query.trim() ? (
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Popular tickers
            </p>
            <div className="flex flex-wrap gap-2">
              {POPULAR_SYMBOLS.map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => selectSymbol(sym)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/50 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <TrendingUp className="h-3 w-3 text-primary" />
                  {sym}
                </button>
              ))}
            </div>
          </div>
        ) : results.length === 0 && !loading ? (
          <div className="py-6 text-center text-sm text-muted-foreground">
            No matches found for &ldquo;{query}&rdquo;. Press Enter to jump to{" "}
            <span className="font-mono font-semibold text-foreground">
              {query.trim().toUpperCase()}
            </span>
            .
          </div>
        ) : (
          <ul
            role="listbox"
            aria-label="Stock search results"
            className="max-h-72 space-y-1 overflow-y-auto"
          >
            {results.map((item, idx) => (
              <li key={`${item.symbol}-${idx}`} role="option" aria-selected={idx === activeIndex}>
                <button
                  type="button"
                  onClick={() => selectSymbol(item.symbol)}
                  className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors ${
                    idx === activeIndex
                      ? "bg-accent text-accent-foreground"
                      : "hover:bg-muted/60"
                  }`}
                >
                  <div className="min-w-0">
                    <span className="font-mono font-semibold text-foreground">
                      {item.displaySymbol || item.symbol}
                    </span>
                    <p className="truncate text-xs text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                  <span className="ml-3 shrink-0 rounded bg-muted px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                    {item.type || "Stock"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  );
}
