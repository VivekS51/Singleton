import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { z } from "zod";
import { getEnv } from "@/lib/env";
import { logger } from "@/lib/services/logger";
import {
  dailyDigestSchema,
  earningsSummarySchema,
  newsSummarySchema,
} from "@/lib/validators/gemini";
import type {
  DailyDigestContent,
  EarningsSurprise,
  NewsArticle,
  NewsSummaryResult,
  StockQuote,
} from "@/types";

const MAX_ARTICLES_BUDGET = 15;

const SYSTEM_DISCLAIMER =
  "Strict rule: Informational only, not financial advice. Never invent numbers, prices, or percentages. Use only the supplied data.";

function getClient(): GoogleGenAI | null {
  const { GEMINI_API_KEY } = getEnv();
  if (!GEMINI_API_KEY || GEMINI_API_KEY === "build-placeholder") {
    return null;
  }
  return new GoogleGenAI({ apiKey: GEMINI_API_KEY });
}

function truncateArticles(articles: NewsArticle[]) {
  return articles.slice(0, MAX_ARTICLES_BUDGET).map((a) => ({
    headline: a.headline.slice(0, 180),
    summary: a.summary.slice(0, 260),
    source: a.source,
  }));
}

async function generateValidatedJson<TSchema extends z.ZodTypeAny>(options: {
  prompt: string;
  responseSchema: Schema;
  zodSchema: TSchema;
}): Promise<z.infer<TSchema> | null> {
  const client = getClient();
  if (!client) return null;
  const { GEMINI_MODEL } = getEnv();
  const models = Array.from(new Set([GEMINI_MODEL, "gemini-3.5-flash-lite"]));

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await client.models.generateContent({
          model,
          contents: options.prompt,
          config: {
            temperature: 0.2,
            responseMimeType: "application/json",
            responseSchema: options.responseSchema,
          },
        });

        const rawText = response.text?.trim();
        if (!rawText) {
          continue;
        }

        const parsedJson: unknown = JSON.parse(rawText);
        const validated = options.zodSchema.safeParse(parsedJson);
        if (validated.success) {
          return validated.data;
        }

        logger.warn("Gemini JSON failed Zod validation", {
          model,
          attempt: attempt + 1,
          issues: validated.error.issues,
        });
      } catch (error) {
        logger.warn("Gemini generation attempt failed", {
          model,
          attempt: attempt + 1,
          error,
        });
      }
    }
  }

  return null;
}

export async function generateWelcomeIntro(params: {
  name: string;
  country: string;
  investmentGoals: string;
  riskTolerance: string;
  preferredIndustry: string;
}): Promise<string> {
  const fallback = `Your Singleton account is ready. We have configured your tracking profile around ${params.preferredIndustry} equities and a ${params.riskTolerance.toLowerCase()} risk profile to support your ${params.investmentGoals.toLowerCase()} goal.`;

  const client = getClient();
  if (!client) return fallback;

  try {
    const { GEMINI_MODEL } = getEnv();
    const models = Array.from(new Set([GEMINI_MODEL, "gemini-3.5-flash-lite"]));
    for (const model of models) {
      try {
        const response = await client.models.generateContent({
          model,
          contents: `${SYSTEM_DISCLAIMER} Write a concise 2-sentence welcome note for ${params.name} (${params.country}) whose goal is "${params.investmentGoals}", risk tolerance is "${params.riskTolerance}", and preferred sector is "${params.preferredIndustry}". Plain text only.`,
        });
        const text = response.text?.trim();
        if (text && text.length > 20) return text;
      } catch (err) {
        logger.warn("Gemini model welcome attempt failed, trying fallback model", { model, error: err });
      }
    }
    return fallback;
  } catch (error) {
    logger.warn("Gemini welcome intro failed; using fallback", { error });
    return fallback;
  }
}

export async function summarizeNews(params: {
  symbol: string;
  articles: NewsArticle[];
}): Promise<NewsSummaryResult> {
  const compact = truncateArticles(params.articles);

  if (compact.length === 0) {
    return {
      headline: `No recent headlines for ${params.symbol}`,
      summary: `There are no recent news articles supplied for ${params.symbol}.`,
      sentiment: "NEUTRAL",
      score: 0,
      keyPoints: [],
    };
  }

  const prompt = `${SYSTEM_DISCLAIMER}
Analyze the following news headlines and summaries for ${params.symbol}:
${JSON.stringify(compact)}
Return JSON summarizing the overall news narrative, sentiment (BULLISH, BEARISH, or NEUTRAL), score (-1 to 1), and up to 4 concise key points.`;

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      headline: { type: Type.STRING },
      summary: { type: Type.STRING },
      sentiment: { type: Type.STRING, enum: ["BULLISH", "BEARISH", "NEUTRAL"] },
      score: { type: Type.NUMBER },
      keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
    },
    required: ["headline", "summary", "sentiment", "score", "keyPoints"],
  };

  const aiResult = await generateValidatedJson({
    prompt,
    responseSchema: schema,
    zodSchema: newsSummarySchema,
  });

  if (aiResult) {
    return aiResult;
  }

  // Plain-text deterministic fallback
  return {
    headline: compact[0]?.headline ?? `${params.symbol} Market Update`,
    summary: compact
      .slice(0, 3)
      .map((a) => a.headline)
      .join(" • "),
    sentiment: "NEUTRAL",
    score: 0,
    keyPoints: compact.slice(0, 3).map((a) => a.headline),
  };
}

export async function generateDailyDigest(params: {
  user: {
    name: string;
    riskProfile?: string;
    favoriteIndustries?: string[];
  };
  watchlist: Array<{ symbol: string; name: string }>;
  quotes: Record<string, StockQuote>;
  newsBySymbol: Record<string, NewsArticle[]>;
}): Promise<DailyDigestContent> {
  const watchlistPayload = params.watchlist.slice(0, 15).map((item) => {
    const q = params.quotes[item.symbol];
    const articles = truncateArticles(params.newsBySymbol[item.symbol] ?? []).slice(0, 4);
    return {
      symbol: item.symbol,
      name: item.name,
      price: q?.currentPrice ?? null,
      percentChange: q?.percentChange ?? null,
      headlines: articles.map((a) => a.headline),
    };
  });

  const marketHeadlines = truncateArticles(params.newsBySymbol.GENERAL ?? []);

  const prompt = `${SYSTEM_DISCLAIMER}
Prepare a daily market digest for ${params.user.name} (risk profile: ${params.user.riskProfile ?? "MODERATE"}).
Watchlist data: ${JSON.stringify(watchlistPayload)}
General market news: ${JSON.stringify(marketHeadlines)}
Summarize the broad market overview, one concise insight per watchlist symbol (if any), and up to 4 items for "whatToWatch".`;

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      marketOverview: { type: Type.STRING },
      watchlistInsights: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            symbol: { type: Type.STRING },
            summary: { type: Type.STRING },
            sentiment: {
              type: Type.STRING,
              enum: ["BULLISH", "BEARISH", "NEUTRAL"],
            },
          },
          required: ["symbol", "summary", "sentiment"],
        },
      },
      whatToWatch: { type: Type.ARRAY, items: { type: Type.STRING } },
    },
    required: ["marketOverview", "watchlistInsights", "whatToWatch"],
  };

  const aiResult = await generateValidatedJson({
    prompt,
    responseSchema: schema,
    zodSchema: dailyDigestSchema,
  });

  if (aiResult) {
    return aiResult;
  }

  return {
    marketOverview:
      marketHeadlines[0]?.headline ??
      "Daily equity summary based on your tracked symbols and recent headlines.",
    watchlistInsights: watchlistPayload.map((w) => ({
      symbol: w.symbol,
      summary:
        w.price !== null
          ? `Latest price ${w.price.toFixed(2)} (${w.percentChange !== null ? `${w.percentChange.toFixed(2)}%` : "0.00%"}).`
          : w.headlines[0] ?? "No recent quote updates.",
      sentiment:
        (w.percentChange ?? 0) > 0.5
          ? "BULLISH"
          : (w.percentChange ?? 0) < -0.5
            ? "BEARISH"
            : "NEUTRAL",
    })),
    whatToWatch: marketHeadlines.slice(0, 3).map((h) => h.headline),
  };
}

export async function summarizeEarnings(params: {
  symbol: string;
  surprise: EarningsSurprise | null;
  news: NewsArticle[];
}): Promise<string> {
  const compactNews = truncateArticles(params.news).slice(0, 5);
  const prompt = `${SYSTEM_DISCLAIMER}
Summarize upcoming earnings context for ${params.symbol} in 2-3 sentences.
Last earnings surprise: ${JSON.stringify(params.surprise)}
Recent headlines: ${JSON.stringify(compactNews)}`;

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      summary: { type: Type.STRING },
    },
    required: ["summary"],
  };

  const aiResult = await generateValidatedJson({
    prompt,
    responseSchema: schema,
    zodSchema: earningsSummarySchema,
  });

  if (aiResult) {
    return aiResult.summary;
  }

  const lastEps =
    params.surprise?.actual !== null && params.surprise?.actual !== undefined
      ? `Last reported EPS was $${params.surprise.actual.toFixed(2)} (vs estimate ${params.surprise.estimate !== null ? `$${params.surprise.estimate.toFixed(2)}` : "N/A"}).`
      : `No prior earnings surprise data is available.`;

  const topHeadline = compactNews[0]?.headline
    ? ` Recent headline: ${compactNews[0].headline}.`
    : "";

  return `${params.symbol} has an upcoming earnings report.${" "}${lastEps}${topHeadline} Informational only, not financial advice.`;
}
