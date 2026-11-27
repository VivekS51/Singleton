import { checkPriceAlertsFn } from "@/lib/inngest/functions/check-price-alerts";
import { dailyMarketDigestFn } from "@/lib/inngest/functions/daily-market-digest";
import { earningsNotifierFn } from "@/lib/inngest/functions/earnings-notifier";
import { generateUserDigestFn } from "@/lib/inngest/functions/generate-user-digest";
import { sendAlertEmailFn } from "@/lib/inngest/functions/send-alert-email";
import { sendWelcomeEmailFn } from "@/lib/inngest/functions/send-welcome-email";

export const inngestFunctions = [
  sendWelcomeEmailFn,
  checkPriceAlertsFn,
  sendAlertEmailFn,
  dailyMarketDigestFn,
  generateUserDigestFn,
  earningsNotifierFn,
];
