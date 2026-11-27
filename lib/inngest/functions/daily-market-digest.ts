import { cron } from "inngest";
import { connectToDatabase } from "@/database/mongoose";
import { DigestLogModel } from "@/database/models/digest-log.model";
import { UserPreferencesModel } from "@/database/models/preferences.model";
import { inngest } from "@/lib/inngest/client";
import { digestRequestedEvent } from "@/lib/inngest/events";
import { logger } from "@/lib/services/logger";

const BATCH_SIZE = 50;

export const dailyMarketDigestFn = inngest.createFunction(
  {
    id: "daily-market-digest",
    retries: 3,
    triggers: [cron("0 * * * *")],
    onFailure: async ({ error }) => {
      logger.error("daily-market-digest failed", { error });
    },
  },
  async ({ step }) => {
    const now = new Date();
    const currentHourUtc = now.getUTCHours();
    const today = now.toISOString().slice(0, 10);

    const dueUserIds = await step.run("find-due-users", async () => {
      await connectToDatabase();

      const [candidates, sentLogs] = await Promise.all([
        UserPreferencesModel.find({
          dailyDigest: true,
          digestHourUtc: currentHourUtc,
        })
          .select("userId")
          .lean(),
        DigestLogModel.find({ date: today }).select("userId").lean(),
      ]);

      const alreadySent = new Set(sentLogs.map((l) => l.userId));
      return candidates
        .map((c) => c.userId)
        .filter((uid) => !alreadySent.has(uid));
    });

    if (dueUserIds.length === 0) {
      return { date: today, hourUtc: currentHourUtc, fannedOut: 0 };
    }

    for (let i = 0; i < dueUserIds.length; i += BATCH_SIZE) {
      const batch = dueUserIds.slice(i, i + BATCH_SIZE);
      await step.sendEvent(
        `fanout-digest-batch-${i}`,
        batch.map((userId) =>
          digestRequestedEvent.create({ userId, date: today })
        )
      );
    }

    return {
      date: today,
      hourUtc: currentHourUtc,
      fannedOut: dueUserIds.length,
    };
  }
);
