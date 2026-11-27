import { z } from "zod";
import { RISK_TOLERANCES } from "@/lib/constants";

export const updatePreferencesSchema = z.object({
  emailAlerts: z.boolean(),
  dailyDigest: z.boolean(),
  earningsNotifications: z.boolean(),
  digestHourUtc: z.number().int().min(0).max(23),
  timezone: z.string().trim().min(2).max(80),
  favoriteIndustries: z.array(z.string().trim().min(1).max(60)).max(12),
  riskProfile: z.enum(RISK_TOLERANCES),
});

export type UpdatePreferencesInput = z.infer<typeof updatePreferencesSchema>;
