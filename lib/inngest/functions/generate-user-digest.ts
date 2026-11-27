import { connectToDatabase } from "@/database/mongoose";
import { DigestLogModel } from "@/database/models/digest-log.model";
import { UserPreferencesModel } from "@/database/models/preferences.model";
import { WatchlistModel } from "@/database/models/watchlist.model";
import { findAuthUserById } from "@/lib/auth/user-lookup";
import { buildDailyDigestEmail } from "@/lib/email/templates/daily-digest";
import { inngest } from "@/lib/inngest/client";
import { digestRequestedEvent } from "@/lib/inngest/events";
import { sendEmail } from "@/lib/services/email.service";
import {
  getBatchQuotes,
  getCompanyNews,
  getMarketNews,
} from "@/lib/services/finnhub.service";
import { generateDailyDigest } from "@/lib/services/gemini.service";
import { logger } from "@/lib/services/logger";
import type { NewsArticle, StockQuote } from "@/types";

export const generateUserDigestFn = inngest.createFunction(
  {
    id: "generate-user-digest",
    retries: 3,
    concurrency: { limit: 5 },
    idempotency: "event.data.userId + ':' + event.data.date",
    triggers: [digestRequestedEvent],
    onFailure: async ({ error }) => {
      logger.error("generate-user-digest failed", { error });
    },
  },
  async ({ event, step }) => {
    const { userId, date } = event.data;

    const alreadyLogged = await step.run("check-digest-log", async () => {
      await connectToDatabase();
      const existing = await DigestLogModel.findOne({ userId, date })
        .select("_id")
        .lean();
      return Boolean(existing);
    });

    if (alreadyLogged) {
      return { skipped: true, reason: "already_sent_today" };
    }

    const userContext = await step.run("load-user-context", async () => {
      await connectToDatabase();
      const [user, prefs, watchlist] = await Promise.all([
        findAuthUserById(userId),
        UserPreferencesModel.findOne({ userId }).lean(),
        WatchlistModel.find({ userId }).select("symbol name").lean(),
      ]);

      return {
        user,
        dailyDigest: prefs ? prefs.dailyDigest : true,
        riskProfile: prefs?.riskProfile ?? "MODERATE",
        favoriteIndustries: prefs?.favoriteIndustries ?? [],
        watchlist: watchlist.map((w) => ({ symbol: w.symbol, name: w.name })),
      };
    });

    if (!userContext.user || !userContext.dailyDigest) {
      return { skipped: true, reason: "user_or_preference_disabled" };
    }

    const marketData = await step.run("fetch-digest-market-data", async () => {
      const now = new Date();
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const to = now.toISOString().slice(0, 10);
      const from = yesterday.toISOString().slice(0, 10);

      const symbols = userContext.watchlist.map((w) => w.symbol).slice(0, 15);
      const [quotesMap, generalNews] = await Promise.all([
        symbols.length > 0
          ? getBatchQuotes(symbols).catch(() => new Map<string, StockQuote>())
          : Promise.resolve(new Map<string, StockQuote>()),
        getMarketNews("general").catch(() => [] as NewsArticle[]),
      ]);

      const quotes: Record<string, StockQuote> = {};
      for (const [sym, quote] of quotesMap.entries()) {
        quotes[sym] = quote;
      }

      const newsBySymbol: Record<string, NewsArticle[]> = {
        GENERAL: generalNews,
      };

      if (symbols.length > 0) {
        await Promise.all(
          symbols.slice(0, 8).map(async (sym) => {
            try {
              newsBySymbol[sym] = await getCompanyNews(sym, from, to);
            } catch {
              newsBySymbol[sym] = [];
            }
          })
        );
      }

      return { quotes, newsBySymbol };
    });

    const digest = await step.run("generate-ai-digest", async () => {
      return generateDailyDigest({
        user: {
          name: userContext.user!.name,
          riskProfile: userContext.riskProfile,
          favoriteIndustries: userContext.favoriteIndustries,
        },
        watchlist: userContext.watchlist,
        quotes: marketData.quotes,
        newsBySymbol: marketData.newsBySymbol,
      });
    });

    const delivery = await step.run("send-digest-email", async () => {
      const template = buildDailyDigestEmail({
        name: userContext.user!.name,
        date,
        digest,
      });

      return sendEmail({
        to: userContext.user!.email,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });
    });

    await step.run("record-digest-log", async () => {
      await connectToDatabase();
      await DigestLogModel.updateOne(
        { userId, date },
        {
          $setOnInsert: {
            userId,
            date,
            status: delivery.sent ? "SENT" : "SKIPPED",
            summary: digest.marketOverview.slice(0, 500),
          },
        },
        { upsert: true }
      );
    });

    return { userId, date, sent: delivery.sent };
  }
);
