import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { nextCookies } from "better-auth/next-js";
import { connectToDatabase } from "@/database/mongoose";
import { getEnv } from "@/lib/env";
import { inngest } from "@/lib/inngest/client";
import { logger } from "@/lib/services/logger";

type MongoDb = Parameters<typeof mongodbAdapter>[0];

function createBetterAuth(db: MongoDb) {
  const env = getEnv();

  const baseURL =
    process.env.BETTER_AUTH_URL ||
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : env.BETTER_AUTH_URL);

  const trustedOrigins = Array.from(
    new Set([
      env.BETTER_AUTH_URL,
      env.NEXT_PUBLIC_APP_URL,
      "https://singleton-nu.vercel.app",
      ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
      ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
        : []),
    ].filter(Boolean))
  );

  const socialProviders =
    env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: env.GOOGLE_CLIENT_ID,
            clientSecret: env.GOOGLE_CLIENT_SECRET,
          },
        }
      : undefined;

  return betterAuth({
    appName: "Singleton",
    baseURL,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins,
    database: mongodbAdapter(db, {
      transaction: false,
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },
    ...(socialProviders ? { socialProviders } : {}),
    user: {
      additionalFields: {
        country: {
          type: "string",
          required: false,
          defaultValue: "United States",
        },
        investmentGoals: {
          type: "string",
          required: false,
          defaultValue: "Long-term Wealth",
        },
        riskTolerance: {
          type: "string",
          required: false,
          defaultValue: "MODERATE",
        },
        preferredIndustry: {
          type: "string",
          required: false,
          defaultValue: "Technology",
        },
      },
    },
    databaseHooks: {
      user: {
        create: {
          after: async (user) => {
            try {
              const riskRaw =
                typeof user.riskTolerance === "string"
                  ? user.riskTolerance
                  : "MODERATE";
              const riskTolerance =
                riskRaw === "CONSERVATIVE" ||
                riskRaw === "MODERATE" ||
                riskRaw === "AGGRESSIVE"
                  ? riskRaw
                  : "MODERATE";

              await inngest.send({
                name: "app/user.created",
                data: {
                  userId: user.id,
                  email: user.email,
                  name: user.name,
                  country:
                    typeof user.country === "string"
                      ? user.country
                      : "United States",
                  investmentGoals:
                    typeof user.investmentGoals === "string"
                      ? user.investmentGoals
                      : "Long-term Wealth",
                  riskTolerance,
                  preferredIndustry:
                    typeof user.preferredIndustry === "string"
                      ? user.preferredIndustry
                      : "Technology",
                },
              });
            } catch (error) {
              logger.warn("Failed to enqueue app/user.created event", {
                userId: user.id,
                error,
              });
            }
          },
        },
      },
    },
    plugins: [nextCookies()],
  });
}

export type AuthInstance = ReturnType<typeof createBetterAuth>;

declare global {
  var __betterAuthInstance: AuthInstance | undefined;
}

/**
 * Returns the cached Better Auth instance backed by Mongoose's native MongoDB `db`.
 */
export async function getAuth(): Promise<AuthInstance> {
  if (globalThis.__betterAuthInstance) {
    return globalThis.__betterAuthInstance;
  }

  const mongooseInstance = await connectToDatabase();
  const db = mongooseInstance.connection.db as unknown as MongoDb | undefined;
  if (!db) {
    throw new Error("MongoDB native db instance is not available");
  }

  const instance = createBetterAuth(db);
  globalThis.__betterAuthInstance = instance;
  return instance;
}
