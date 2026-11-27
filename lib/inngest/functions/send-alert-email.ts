import { connectToDatabase } from "@/database/mongoose";
import { AlertModel } from "@/database/models/alert.model";
import { AlertEventModel } from "@/database/models/alert-event.model";
import { UserPreferencesModel } from "@/database/models/preferences.model";
import { findAuthUserById } from "@/lib/auth/user-lookup";
import { buildAlertEmail } from "@/lib/email/templates/alert";
import { inngest } from "@/lib/inngest/client";
import { alertTriggeredEvent } from "@/lib/inngest/events";
import { sendEmail } from "@/lib/services/email.service";
import { logger } from "@/lib/services/logger";

export const sendAlertEmailFn = inngest.createFunction(
  {
    id: "send-alert-email",
    retries: 3,
    idempotency: "event.data.alertEventId",
    triggers: [alertTriggeredEvent],
    onFailure: async ({ error }) => {
      logger.error("send-alert-email failed", { error });
    },
  },
  async ({ event, step }) => {
    const { alertId, alertEventId, userId, symbol, observedValue } = event.data;

    const context = await step.run("load-alert-context", async () => {
      await connectToDatabase();
      const [alertEvent, alert, prefs, user] = await Promise.all([
        AlertEventModel.findById(alertEventId).lean(),
        AlertModel.findById(alertId).lean(),
        UserPreferencesModel.findOne({ userId }).lean(),
        findAuthUserById(userId),
      ]);

      return {
        alreadySent: alertEvent?.emailSent ?? false,
        emailAlertsEnabled: prefs ? prefs.emailAlerts : true,
        userEmail: user?.email ?? null,
        alert: alert
          ? {
              name: alert.name,
              type: alert.type,
              condition: alert.condition,
              threshold: alert.threshold,
            }
          : null,
      };
    });

    if (
      context.alreadySent ||
      !context.emailAlertsEnabled ||
      !context.userEmail ||
      !context.alert
    ) {
      return {
        skipped: true,
        reason: context.alreadySent
          ? "already_sent"
          : !context.emailAlertsEnabled
            ? "email_alerts_disabled"
            : "missing_context",
      };
    }

    const delivery = await step.run("deliver-alert-email", async () => {
      const template = buildAlertEmail({
        symbol,
        name: context.alert!.name,
        type: context.alert!.type,
        condition: context.alert!.condition,
        threshold: context.alert!.threshold,
        observedValue,
      });

      return sendEmail({
        to: context.userEmail!,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });
    });

    if (delivery.sent) {
      await step.run("mark-alert-event-emailed", async () => {
        await connectToDatabase();
        await AlertEventModel.updateOne(
          { _id: alertEventId },
          { $set: { emailSent: true } }
        );
      });
    }

    return { alertEventId, sent: delivery.sent };
  }
);
