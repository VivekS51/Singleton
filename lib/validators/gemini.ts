import { z } from "zod";

export const sentimentSchema = z.enum(["BULLISH", "BEARISH", "NEUTRAL"]);

export const newsSummarySchema = z.object({
  headline: z.string().min(1),
  summary: z.string().min(1),
  sentiment: sentimentSchema,
  score: z.number().min(-1).max(1),
  keyPoints: z.array(z.string().min(1)).max(6),
});

export const dailyDigestSchema = z.object({
  marketOverview: z.string().min(1),
  watchlistInsights: z.array(
    z.object({
      symbol: z.string().min(1),
      summary: z.string().min(1),
      sentiment: sentimentSchema,
    })
  ),
  whatToWatch: z.array(z.string().min(1)).max(6),
});

export const earningsSummarySchema = z.object({
  summary: z.string().min(1),
});
