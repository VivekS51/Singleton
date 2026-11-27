import { z } from "zod";

export const finnhubSearchSchema = z.object({
  count: z.number().optional().default(0),
  result: z
    .array(
      z.object({
        description: z.string().default(""),
        displaySymbol: z.string().default(""),
        symbol: z.string().min(1),
        type: z.string().default(""),
      })
    )
    .default([]),
});

export const finnhubQuoteSchema = z.object({
  c: z.number(),
  d: z.number().nullable().default(0),
  dp: z.number().nullable().default(0),
  h: z.number().default(0),
  l: z.number().default(0),
  o: z.number().default(0),
  pc: z.number().default(0),
  t: z.number().default(0),
});

export const finnhubCandleSchema = z.object({
  s: z.enum(["ok", "no_data"]),
  c: z.array(z.number()).optional().default([]),
  h: z.array(z.number()).optional().default([]),
  l: z.array(z.number()).optional().default([]),
  o: z.array(z.number()).optional().default([]),
  t: z.array(z.number()).optional().default([]),
  v: z.array(z.number()).optional().default([]),
});

export const finnhubCompanyProfileSchema = z.object({
  country: z.string().optional().default(""),
  currency: z.string().optional().default("USD"),
  exchange: z.string().optional().default(""),
  finnhubIndustry: z.string().optional().default("General"),
  ipo: z.string().optional().default(""),
  logo: z.string().optional().default(""),
  marketCapitalization: z.number().optional().default(0),
  name: z.string().optional().default(""),
  shareOutstanding: z.number().optional().default(0),
  ticker: z.string().optional().default(""),
  weburl: z.string().optional().default(""),
});

export const finnhubMetricsSchema = z.object({
  metric: z
    .object({
      peBasicExclExtraTTM: z.number().nullable().optional(),
      epsBasicExclExtraItemsTTM: z.number().nullable().optional(),
      "52WeekHigh": z.number().nullable().optional(),
      "52WeekLow": z.number().nullable().optional(),
      marketCapitalization: z.number().nullable().optional(),
      beta: z.number().nullable().optional(),
      dividendYieldIndicatedAnnual: z.number().nullable().optional(),
      "10DayAverageTradingVolume": z.number().nullable().optional(),
    })
    .passthrough()
    .optional()
    .default({}),
});

export const finnhubNewsItemSchema = z.object({
  id: z.number(),
  category: z.string().optional().default("general"),
  datetime: z.number(),
  headline: z.string(),
  image: z.string().optional().default(""),
  related: z.string().optional().default(""),
  source: z.string().optional().default("Market News"),
  summary: z.string().optional().default(""),
  url: z.string().optional().default(""),
});

export const finnhubNewsArraySchema = z.array(finnhubNewsItemSchema);

export const finnhubRecommendationSchema = z.array(
  z.object({
    buy: z.number().default(0),
    hold: z.number().default(0),
    period: z.string(),
    sell: z.number().default(0),
    strongBuy: z.number().default(0),
    strongSell: z.number().default(0),
    symbol: z.string(),
  })
);

export const finnhubEarningsCalendarSchema = z.object({
  earningsCalendar: z
    .array(
      z.object({
        date: z.string(),
        epsActual: z.number().nullable().optional(),
        epsEstimate: z.number().nullable().optional(),
        hour: z.string().optional().default(""),
        quarter: z.number().nullable().optional(),
        revenueActual: z.number().nullable().optional(),
        revenueEstimate: z.number().nullable().optional(),
        symbol: z.string(),
        year: z.number().nullable().optional(),
      })
    )
    .default([]),
});

export const finnhubEarningsSurpriseSchema = z.array(
  z.object({
    actual: z.number().nullable().optional(),
    estimate: z.number().nullable().optional(),
    period: z.string(),
    quarter: z.number(),
    surprise: z.number().nullable().optional(),
    surprisePercent: z.number().nullable().optional(),
    symbol: z.string(),
    year: z.number(),
  })
);
