import mongoose from "mongoose";
import dns from "node:dns";
import { getEnv } from "@/lib/env";
import { logger } from "@/lib/services/logger";

// Fallback to public DNS servers if local DNS resolver has trouble with SRV records on Windows
try {
  if (process.platform === "win32") {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  }
} catch {
  // Ignore if not supported in the execution environment
}

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var __mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = globalThis.__mongooseCache ?? {
  conn: null,
  promise: null,
};

globalThis.__mongooseCache = cached;

/**
 * Establishes and caches a singleton Mongoose connection across hot reloads.
 */
export async function connectToDatabase(): Promise<typeof mongoose> {
  if (cached.conn) {
    return cached.conn;
  }

  const { MONGODB_URI } = getEnv();

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(MONGODB_URI, {
        dbName: "singleton",
        bufferCommands: false,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000,
      })
      .then((instance) => {
        logger.info("Connected to MongoDB");
        return instance;
      })
      .catch((error) => {
        cached.promise = null;
        logger.error("MongoDB connection failed", { error });
        throw error;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}
