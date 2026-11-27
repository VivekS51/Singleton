import { connectToDatabase } from "@/database/mongoose";
import { UserPreferencesModel } from "@/database/models/preferences.model";
import { buildWelcomeEmail } from "@/lib/email/templates/welcome";
import { inngest } from "@/lib/inngest/client";
import { userCreatedEvent } from "@/lib/inngest/events";
import { sendEmail } from "@/lib/services/email.service";
import { generateWelcomeIntro } from "@/lib/services/gemini.service";
import { logger } from "@/lib/services/logger";

export const sendWelcomeEmailFn = inngest.createFunction(
  {
    id: "send-welcome-email",
    retries: 3,
    triggers: [userCreatedEvent],
    onFailure: async ({ error }) => {
      logger.error("send-welcome-email failed", { error });
    },
  },
  async ({ event, step }) => {
    const {
      userId,
      email,
      name,
      country,
      investmentGoals,
      riskTolerance,
      preferredIndustry,
    } = event.data;

    await step.run("create-default-preferences", async () => {
      await connectToDatabase();
      await UserPreferencesModel.updateOne(
        { userId },
        {
          $setOnInsert: {
            userId,
            emailAlerts: true,
            dailyDigest: true,
            earningsNotifications: true,
            digestHourUtc: 13,
            timezone: "America/New_York",
            favoriteIndustries: [preferredIndustry],
            riskProfile: riskTolerance,
          },
        },
        { upsert: true }
      );
    });

    const intro = await step.run("generate-welcome-intro", async () => {
      return generateWelcomeIntro({
        name,
        country,
        investmentGoals,
        riskTolerance,
        preferredIndustry,
      });
    });

    const delivery = await step.run("send-welcome-email", async () => {
      const template = buildWelcomeEmail({
        name,
        intro,
        preferredIndustry,
      });
      return sendEmail({
        to: email,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });
    });

    return { userId, delivery };
  }
);
