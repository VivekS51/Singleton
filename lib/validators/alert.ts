import { z } from "zod";
import { symbolSchema } from "@/lib/validators/stock";

export const alertTypeSchema = z.enum([
  "PRICE",
  "PERCENT_CHANGE",
  "VOLUME_SPIKE",
]);

export const alertConditionSchema = z.enum(["ABOVE", "BELOW"]);

export const alertFrequencySchema = z.enum(["ONCE", "DAILY", "ALWAYS"]);

export const createAlertSchema = z.object({
  symbol: symbolSchema,
  name: z.string().trim().min(1, "Company name is required").max(160),
  type: alertTypeSchema,
  condition: alertConditionSchema,
  threshold: z
    .number({ message: "Threshold must be a number" })
    .finite("Threshold must be a valid number")
    .refine((v) => v !== 0, "Threshold cannot be zero"),
  frequency: alertFrequencySchema,
  cooldownMinutes: z
    .number({ message: "Cooldown must be a number" })
    .int()
    .min(5, "Cooldown must be at least 5 minutes")
    .max(1440, "Cooldown cannot exceed 1440 minutes"),
});

export const updateAlertSchema = createAlertSchema.extend({
  id: z.string().trim().min(1),
});

export const toggleAlertSchema = z.object({
  id: z.string().trim().min(1),
  isActive: z.boolean(),
});

export type CreateAlertInput = z.infer<typeof createAlertSchema>;
export type UpdateAlertInput = z.infer<typeof updateAlertSchema>;
