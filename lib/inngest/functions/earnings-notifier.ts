import { cron } from "inngest";
import { connectToDatabase } from "@/database/mongoose";
import { EarningsLogModel } from "@/database/models/earnings-log.model";
import { UserPreferencesModel } from "@/database/models/preferences.model";
import { WatchlistModel } from "@/database/models/watchlist.model";
import { findAuthUserById } from "@/lib/auth/user-lookup";
import { buildEarningsEmail } from "@/lib/email/templates/earnings";
import { inngest } from "@/lib/inngest/client";
import { sendEmail } from "@/lib/services/email.service";
import {
  getCompanyNews,
  getEarningsCalendar,
  getEarningsSurprises,
} from "@/lib/services/finnhub.service";
import { summarizeEarnings } from "@/lib/services/gemini.service";
import { logger } from "@/lib/services/logger";

export const earningsNotifierFn = inngest.createFunction(
  {
    id: "earnings-notifier",
    retries: 3,
    triggers: [cron("0 12 * * *")],
    onFailure: async ({ error }) => {
      logger.error("earnings-notifier failed", { error });
    },
  },
  async ({ step }) => {
    const calendar = await step.run("fetch-upcoming-earnings", async () => {
      const now = new Date();
      const plus3Days = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
      const from = now.toISOString().slice(0, 10);
      const to = plus3Days.toISOString().slice(0, 10);
      return getEarningsCalendar(from, to).catch(() => []);
    });

    if (calendar.length === 0) {
      return { matches: 0, notified: 0 };
    }

    const upcomingBySymbol = new Map<string, (typeof calendar)[number]>();
    for (const item of calendar) {
      if (!item) continue;
      if (!upcomingBySymbol.has(item.symbol)) {
        upcomingBySymbol.set(item.symbol, item);
      }
    }
    const symbols = Array.from(upcomingBySymbol.keys());

    const matches = await step.run("match-watchlists", async () => {
      await connectToDatabase();
      const watchlistRows = await WatchlistModel.find({
        symbol: { $in: symbols },
      })
        .select("userId symbol")
        .lean();

      if (watchlistRows.length === 0) return [];

      const userIds = Array.from(new Set(watchlistRows.map((w) => w.userId)));
      const [prefs, existingLogs] = await Promise.all([
        UserPreferencesModel.find({ userId: { $in: userIds } })
          .select("userId earningsNotifications")
          .lean(),
        EarningsLogModel.find({
          userId: { $in: userIds },
          symbol: { $in: symbols },
        })
          .select("userId symbol earningsDate")
          .lean(),
      ]);

      const prefMap = new Map(
        prefs.map((p) => [p.userId, p.earningsNotifications])
      );
      const sentKeys = new Set(
        existingLogs.map((l) => `${l.userId}:${l.symbol}:${l.earningsDate}`)
      );

      const pending: Array<{
        userId: string;
        symbol: string;
        earningsDate: string;
        hour: string;
        epsEstimate: number | null;
      }> = [];

      for (const row of watchlistRows) {
        const enabled = prefMap.get(row.userId) ?? true;
        if (!enabled) continue;

        const cal = upcomingBySymbol.get(row.symbol);
        if (!cal) continue;

        const key = `${row.userId}:${row.symbol}:${cal.date}`;
        if (sentKeys.has(key)) continue;

        pending.push({
          userId: row.userId,
          symbol: row.symbol,
          earningsDate: cal.date,
          hour: cal.hour,
          epsEstimate: cal.epsEstimate,
        });
      }

      return pending;
    });

    let notified = 0;
    for (const item of matches) {
      const result = await step.run(
        `notify-${item.userId}-${item.symbol}-${item.earningsDate}`,
        async () => {
          await connectToDatabase();
          const already = await EarningsLogModel.findOne({
            userId: item.userId,
            symbol: item.symbol,
            earningsDate: item.earningsDate,
          })
            .select("_id")
            .lean();
          if (already) return { sent: false };

          const user = await findAuthUserById(item.userId);
          if (!user) return { sent: false };

          const now = new Date();
          const twoWeeksAgo = new Date(
            now.getTime() - 14 * 24 * 60 * 60 * 1000
          );
          const [surprises, news] = await Promise.all([
            getEarningsSurprises(item.symbol).catch(() => []),
            getCompanyNews(
              item.symbol,
              twoWeeksAgo.toISOString().slice(0, 10),
              now.toISOString().slice(0, 10)
            ).catch(() => []),
          ]);

          const aiBrief = await summarizeEarnings({
            symbol: item.symbol,
            surprise: surprises[0] ?? null,
            news,
          });

          const template = buildEarningsEmail({
            symbol: item.symbol,
            earningsDate: item.earningsDate,
            hour: item.hour,
            epsEstimate: item.epsEstimate,
            aiBrief,
          });

          const delivery = await sendEmail({
            to: user.email,
            subject: template.subject,
            html: template.html,
            text: template.text,
          });

          await EarningsLogModel.updateOne(
            {
              userId: item.userId,
              symbol: item.symbol,
              earningsDate: item.earningsDate,
            },
            { $setOnInsert: { sentAt: new Date() } },
            { upsert: true }
          );

          return { sent: delivery.sent };
        }
      );

      if (result.sent) notified += 1;
    }

    return { matches: matches.length, notified };
  }
);
