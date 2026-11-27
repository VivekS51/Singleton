"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import pLimit from "p-limit";
import { connectToDatabase } from "@/database/mongoose";
import { WatchlistModel } from "@/database/models/watchlist.model";
import { requireUser } from "@/lib/auth/session";
import { MAX_WATCHLIST_ITEMS } from "@/lib/constants";
import {
  getBatchQuotes,
  getCompanyProfile,
} from "@/lib/services/finnhub.service";
import { logger } from "@/lib/services/logger";
import { normalizeSymbol } from "@/lib/utils";
import { symbolSchema } from "@/lib/validators/stock";
import type { ActionResult, WatchlistItemDTO } from "@/types";

const addWatchlistSchema = z.object({
  symbol: symbolSchema,
  name: z.string().trim().min(1).max(160),
  exchange: z.string().trim().max(40).optional(),
});

const profileLimit = pLimit(5);

export async function addToWatchlist(
  input: z.infer<typeof addWatchlistSchema>
): Promise<ActionResult<{ symbol: string }>> {
  const user = await requireUser();
  const parsed = addWatchlistSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid watchlist input",
    };
  }

  try {
    await connectToDatabase();
    const count = await WatchlistModel.countDocuments({ userId: user.id });
    if (count >= MAX_WATCHLIST_ITEMS) {
      return {
        success: false,
        error: `Watchlist limit of ${MAX_WATCHLIST_ITEMS} stocks reached`,
      };
    }

    const symbol = normalizeSymbol(parsed.data.symbol);
    await WatchlistModel.updateOne(
      { userId: user.id, symbol },
      {
        $setOnInsert: {
          userId: user.id,
          symbol,
          name: parsed.data.name,
          exchange: parsed.data.exchange,
          addedAt: new Date(),
        },
      },
      { upsert: true }
    );

    revalidatePath("/");
    revalidatePath("/watchlist");
    revalidatePath(`/stocks/${symbol}`);

    return { success: true, data: { symbol } };
  } catch (error) {
    logger.error("addToWatchlist failed", { userId: user.id, error });
    return { success: false, error: "Failed to add stock to watchlist" };
  }
}

export async function removeFromWatchlist(
  rawSymbol: string
): Promise<ActionResult<{ symbol: string }>> {
  const user = await requireUser();
  const parsed = symbolSchema.safeParse(rawSymbol);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid symbol",
    };
  }

  const symbol = parsed.data;
  try {
    await connectToDatabase();
    await WatchlistModel.deleteOne({ userId: user.id, symbol });

    revalidatePath("/");
    revalidatePath("/watchlist");
    revalidatePath(`/stocks/${symbol}`);

    return { success: true, data: { symbol } };
  } catch (error) {
    logger.error("removeFromWatchlist failed", { userId: user.id, symbol, error });
    return { success: false, error: "Failed to remove stock from watchlist" };
  }
}

export async function isInWatchlist(
  rawSymbol: string
): Promise<ActionResult<boolean>> {
  const user = await requireUser();
  const parsed = symbolSchema.safeParse(rawSymbol);
  if (!parsed.success) {
    return { success: false, error: "Invalid symbol" };
  }

  try {
    await connectToDatabase();
    const doc = await WatchlistModel.findOne({
      userId: user.id,
      symbol: parsed.data,
    })
      .select("_id")
      .lean();

    return { success: true, data: Boolean(doc) };
  } catch (error) {
    logger.error("isInWatchlist failed", { userId: user.id, error });
    return { success: false, error: "Failed to check watchlist" };
  }
}

export async function getWatchlist(): Promise<ActionResult<WatchlistItemDTO[]>> {
  const user = await requireUser();

  try {
    await connectToDatabase();
    const rows = await WatchlistModel.find({ userId: user.id })
      .sort({ addedAt: -1 })
      .lean();

    if (rows.length === 0) {
      return { success: true, data: [] };
    }

    const symbols = rows.map((r) => r.symbol);
    const [quotesMap, profiles] = await Promise.all([
      getBatchQuotes(symbols).catch(() => new Map()),
      Promise.all(
        symbols.map((sym) =>
          profileLimit(async () => {
            try {
              const p = await getCompanyProfile(sym);
              return [sym, p] as const;
            } catch {
              return null;
            }
          })
        )
      ),
    ]);

    const profileMap = new Map(
      profiles.filter((entry): entry is NonNullable<typeof entry> => entry !== null)
    );

    const items: WatchlistItemDTO[] = rows.map((row) => {
      const quote = quotesMap.get(row.symbol) ?? null;
      const profile = profileMap.get(row.symbol);
      const sparkline = quote
        ? [
            quote.previousClose || quote.currentPrice,
            quote.open || quote.currentPrice,
            quote.low || quote.currentPrice,
            quote.high || quote.currentPrice,
            quote.currentPrice,
          ]
        : [];

      return {
        id: String(row._id),
        userId: row.userId,
        symbol: row.symbol,
        name: row.name,
        exchange: row.exchange ?? profile?.exchange,
        addedAt: new Date(row.addedAt).toISOString(),
        quote,
        industry: profile?.finnhubIndustry ?? "General",
        marketCap: profile?.marketCapitalization ?? null,
        sparkline,
      };
    });

    return { success: true, data: items };
  } catch (error) {
    logger.error("getWatchlist failed", { userId: user.id, error });
    return { success: false, error: "Failed to load watchlist" };
  }
}
