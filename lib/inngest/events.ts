import { eventType } from "inngest";
import { z } from "zod";

export const userCreatedEventSchema = z.object({
  userId: z.string().min(1),
  email: z.string().email(),
  name: z.string().min(1),
  country: z.string(),
  investmentGoals: z.string(),
  riskTolerance: z.enum(["CONSERVATIVE", "MODERATE", "AGGRESSIVE"]),
  preferredIndustry: z.string(),
});

export const alertTriggeredEventSchema = z.object({
  alertId: z.string().min(1),
  alertEventId: z.string().min(1),
  userId: z.string().min(1),
  symbol: z.string().min(1),
  observedValue: z.number(),
});

export const digestRequestedEventSchema = z.object({
  userId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const userCreatedEvent = eventType("app/user.created", {
  schema: userCreatedEventSchema,
});

export const alertTriggeredEvent = eventType("app/alert.triggered", {
  schema: alertTriggeredEventSchema,
});

export const digestRequestedEvent = eventType("app/digest.requested", {
  schema: digestRequestedEventSchema,
});

export type UserCreatedEventData = z.infer<typeof userCreatedEventSchema>;
export type AlertTriggeredEventData = z.infer<typeof alertTriggeredEventSchema>;
export type DigestRequestedEventData = z.infer<typeof digestRequestedEventSchema>;
