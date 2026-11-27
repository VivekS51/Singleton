"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { BellPlus, BookmarkCheck, BookmarkPlus, Loader2 } from "lucide-react";
import {
  addToWatchlist,
  removeFromWatchlist,
} from "@/lib/actions/watchlist.actions";
import { Button } from "@/components/ui/button";

interface WatchlistToggleButtonProps {
  symbol: string;
  name: string;
  exchange?: string;
  initialInWatchlist: boolean;
}

export function WatchlistToggleButton({
  symbol,
  name,
  exchange,
  initialInWatchlist,
}: WatchlistToggleButtonProps) {
  const [inWatchlist, setInWatchlist] = useState(initialInWatchlist);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleToggle() {
    setError(null);
    startTransition(async () => {
      const res = inWatchlist
        ? await removeFromWatchlist(symbol)
        : await addToWatchlist({ symbol, name, exchange });

      if (res.success) {
        setInWatchlist(!inWatchlist);
      } else {
        setError(res.error);
      }
    });
  }

  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant={inWatchlist ? "secondary" : "outline"}
          size="sm"
          disabled={isPending}
          onClick={handleToggle}
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : inWatchlist ? (
            <BookmarkCheck className="h-4 w-4 text-primary" />
          ) : (
            <BookmarkPlus className="h-4 w-4" />
          )}
          {inWatchlist ? "In Watchlist" : "Add to Watchlist"}
        </Button>
        <Button asChild size="sm">
          <Link href={`/alerts?symbol=${encodeURIComponent(symbol)}&name=${encodeURIComponent(name)}`}>
            <BellPlus className="h-4 w-4" />
            Create Alert
          </Link>
        </Button>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
