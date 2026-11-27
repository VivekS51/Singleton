import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth/auth";
import { logger } from "@/lib/services/logger";

async function authHandler(request: Request): Promise<Response> {
  try {
    const auth = await getAuth();
    return await auth.handler(request);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Authentication service error";
    logger.error("Authentication handler failed", {
      error,
      url: request.url,
      method: request.method,
    });
    return new Response(
      JSON.stringify({
        error: message,
        code: "AUTH_DATABASE_UNAVAILABLE",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}

export const { GET, POST, PATCH, PUT, DELETE } = toNextJsHandler(authHandler);

