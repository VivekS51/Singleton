import { cron } from "inngest";
import { connectToDatabase } from "@/database/mongoose";
import { AlertModel } from "@/database/models/alert.model";
import { AlertEventModel } from "@/database/models/alert-event.model";
import { inngest } from "@/lib/inngest/client";
import { alertTriggeredEvent } from "@/lib/inngest/events";
import { evaluateAlert } from "@/lib/services/alert-evaluator";
import { getBatchQuotes, getMetrics } from "@/lib/services/finnhub.service";
import { logger } from "@/lib/services/logger";

function isWithinUsMarketHoursUtc(now: Date): boolean {
  const day = now.getUTCDay(); // 1..5 Mon-Fri
  if (day === 0 || day === 6) return false;
  const minutesUtc = now.getUTCHours() * 60 + now.getUTCMinutes();
  // 13:30 UTC (810) through 21:00 UTC (1260)
  return minutesUtc >= 13 * 60 + 30 && minutesUtc <= 21 * 60;
}

export const checkPriceAlertsFn = inngest.createFunction(
  {
    id: "check-price-alerts",
    retries: 3,
    triggers: [cron("*/5 * * * 1-5")],
    onFailure: async ({ error }) => {
      logger.error("check-price-alerts failed", { error });
    },
  },
  async ({ step }) => {
    const now = new Date();
    if (!isWithinUsMarketHoursUtc(now)) {
      return { skipped: true, reason: "outside_market_hours" };
    }

    const activeAlerts = await step.run("load-active-alerts", async () => {
      await connectToDatabase();
      const docs = await AlertModel.find({ isActive: true }).lean();
      return docs.map((d) => ({
        id: String(d._id),
        userId: d.userId,
        symbol: d.symbol,
        name: d.name,
        type: d.type,
        condition: d.condition,
        threshold: d.threshold,
        frequency: d.frequency,
        cooldownMinutes: d.cooldownMinutes,
        isActive: d.isActive,
        lastTriggeredAt: d.lastTriggeredAt
          ? new Date(d.lastTriggeredAt).toISOString()
          : null,
        triggerCount: d.triggerCount,
      }));
    });

    if (activeAlerts.length === 0) {
      return { checked: 0, triggered: 0 };
    }

    const uniqueSymbols = Array.from(
      new Set(activeAlerts.map((a) => a.symbol))
    );
    const volumeSymbols = Array.from(
      new Set(
        activeAlerts
          .filter((a) => a.type === "VOLUME_SPIKE")
          .map((a) => a.symbol)
      )
    );

    const marketSnapshots = await step.run("fetch-market-quotes", async () => {
      const quotesMap = await getBatchQuotes(uniqueSymbols);
      const metricsEntries = await Promise.all(
        volumeSymbols.map(async (sym) => {
          try {
            const m = await getMetrics(sym);
            return [sym, m.avgVolume10Day] as const;
          } catch {
            return [sym, null] as const;
          }
        })
      );
      const avgVolMap = new Map(metricsEntries);

      const snapshots: Record<
        string,
        {
          currentPrice: number;
          percentChange: number;
          currentVolume?: number | null;
          avgVolume?: number | null;
        }
      > = {};

      for (const [sym, quote] of quotesMap.entries()) {
        snapshots[sym] = {
          currentPrice: quote.currentPrice,
          percentChange: quote.percentChange,
          avgVolume: avgVolMap.get(sym) ?? null,
          currentVolume: null,
        };
      }
      return snapshots;
    });

    const triggeredPayloads = await step.run(
      "evaluate-and-record-alerts",
      async () => {
        await connectToDatabase();
        const evalTime = new Date();
        const triggered: Array<{
          alertId: string;
          alertEventId: string;
          userId: string;
          symbol: string;
          observedValue: number;
        }> = [];

        for (const alert of activeAlerts) {
          const snapshot = marketSnapshots[alert.symbol];
          if (!snapshot) continue;

          const result = evaluateAlert(alert, snapshot, evalTime);
          if (!result.triggered || result.observedValue === null) {
            continue;
          }

          const eventDoc = await AlertEventModel.create({
            alertId: alert.id,
            userId: alert.userId,
            symbol: alert.symbol,
            observedValue: result.observedValue,
            threshold: alert.threshold,
            emailSent: false,
            triggeredAt: evalTime,
          });

          await AlertModel.updateOne(
            { _id: alert.id },
            {
              $set: {
                lastTriggeredAt: evalTime,
                isActive: result.nextIsActive,
              },
              $inc: { triggerCount: 1 },
            }
          );

          triggered.push({
            alertId: alert.id,
            alertEventId: String(eventDoc._id),
            userId: alert.userId,
            symbol: alert.symbol,
            observedValue: result.observedValue,
          });
        }

        return triggered;
      }
    );

    if (triggeredPayloads.length > 0) {
      await step.sendEvent(
        "emit-alert-triggered-events",
        triggeredPayloads.map((item) => alertTriggeredEvent.create(item))
      );
    }

    return {
      checked: activeAlerts.length,
      triggered: triggeredPayloads.length,
    };
  }
);
