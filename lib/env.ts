import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
  BETTER_AUTH_SECRET: z
    .string()
    .min(16, "BETTER_AUTH_SECRET must be at least 16 characters"),
  BETTER_AUTH_URL: z.string().url().default("https://singleton-nu.vercel.app"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("https://singleton-nu.vercel.app"),
  FINNHUB_API_KEY: z.string().min(1, "FINNHUB_API_KEY is required"),
  GEMINI_API_KEY: z.string().min(1, "GEMINI_API_KEY is required"),
  GEMINI_MODEL: z.string().min(1).default("gemini-3.5-flash-lite"),
  INNGEST_EVENT_KEY: z.string().optional().default(""),
  INNGEST_SIGNING_KEY: z.string().optional().default(""),
  SMTP_HOST: z.string().default("smtp.gmail.com"),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().default("vivekbites@gmail.com"),
  SMTP_PASS: z.string().optional().default(""),
  EMAIL_FROM: z.string().min(1).default("Singleton <vivekbites@gmail.com>"),
  CRON_SECRET: z.string().optional().default(""),
  GOOGLE_CLIENT_ID: z.string().optional().default(""),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(""),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

function isBuildPhase(): boolean {
  return process.env.NEXT_PHASE === "phase-production-build";
}

function formatZodIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
}

/**
 * Validates and returns server environment variables.
 * During build or testing without populated secrets, falls back to build-safe placeholders.
 */
export function getEnv(): ServerEnv {
  if (cachedEnv) {
    return cachedEnv;
  }

  const raw = {
    NODE_ENV: process.env.NODE_ENV,
    MONGODB_URI: process.env.MONGODB_URI,
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL:
      process.env.BETTER_AUTH_URL ||
      (process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : "https://singleton-nu.vercel.app"),
    NEXT_PUBLIC_APP_URL:
      process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : "https://singleton-nu.vercel.app"),
    FINNHUB_API_KEY: process.env.FINNHUB_API_KEY,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GEMINI_MODEL: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    INNGEST_EVENT_KEY: process.env.INNGEST_EVENT_KEY,
    INNGEST_SIGNING_KEY: process.env.INNGEST_SIGNING_KEY,
    SMTP_HOST: process.env.SMTP_HOST || "smtp.gmail.com",
    SMTP_PORT: process.env.SMTP_PORT || "587",
    SMTP_USER: process.env.SMTP_USER || "vivekbites@gmail.com",
    SMTP_PASS: process.env.SMTP_PASS,
    EMAIL_FROM: process.env.EMAIL_FROM || "Singleton <vivekbites@gmail.com>",
    CRON_SECRET: process.env.CRON_SECRET,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
  };

  const parsed = serverEnvSchema.safeParse(raw);

  if (!parsed.success) {
    if (isBuildPhase() || process.env.VITEST === "true") {
      cachedEnv = serverEnvSchema.parse({
        ...raw,
        MONGODB_URI:
          raw.MONGODB_URI || "mongodb://127.0.0.1:27017/singleton",
        BETTER_AUTH_SECRET:
          raw.BETTER_AUTH_SECRET || "build-placeholder-secret-do-not-use-prod",
        FINNHUB_API_KEY: raw.FINNHUB_API_KEY || "build-placeholder",
        GEMINI_API_KEY: raw.GEMINI_API_KEY || "build-placeholder",
      });
      return cachedEnv;
    }

    throw new Error(
      `Missing required environment variables in deployment: ${formatZodIssues(
        parsed.error
      )}. Please configure them in your Vercel Project Settings -> Environment Variables.`
    );
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export function getPublicAppUrl(): string {
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  return (
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "https://singleton-nu.vercel.app")
  );
}

export const env: ServerEnv = new Proxy({} as ServerEnv, {
  get(_target, prop: string | symbol) {
    const resolved = getEnv();
    return resolved[prop as keyof ServerEnv];
  },
});
