export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface RateLimiter {
  consume(key: string): Promise<RateLimitResult>;
}

interface Bucket {
  tokens: number;
  lastRefillMs: number;
}

/**
 * In-memory token bucket rate limiter.
 * Implements `RateLimiter` so an Upstash/Redis backend can replace it cleanly.
 */
export class InMemoryTokenBucketRateLimiter implements RateLimiter {
  private readonly buckets = new Map<string, Bucket>();
  private readonly capacity: number;
  private readonly refillRatePerMs: number;

  constructor(options: { capacity: number; windowMs: number }) {
    this.capacity = options.capacity;
    this.refillRatePerMs = options.capacity / options.windowMs;
  }

  async consume(key: string): Promise<RateLimitResult> {
    const now = Date.now();
    const existing = this.buckets.get(key) ?? {
      tokens: this.capacity,
      lastRefillMs: now,
    };

    const elapsed = Math.max(0, now - existing.lastRefillMs);
    const refilled = Math.min(
      this.capacity,
      existing.tokens + elapsed * this.refillRatePerMs
    );

    if (refilled < 1) {
      const missing = 1 - refilled;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil(missing / (this.refillRatePerMs * 1000))
      );
      this.buckets.set(key, { tokens: refilled, lastRefillMs: now });
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds,
      };
    }

    const remainingTokens = refilled - 1;
    this.buckets.set(key, { tokens: remainingTokens, lastRefillMs: now });
    return {
      allowed: true,
      remaining: Math.floor(remainingTokens),
      retryAfterSeconds: 0,
    };
  }
}

declare global {
  var __apiRateLimiter: RateLimiter | undefined;
}

export const apiRateLimiter: RateLimiter =
  globalThis.__apiRateLimiter ??
  new InMemoryTokenBucketRateLimiter({
    capacity: 60,
    windowMs: 60 * 1000,
  });

globalThis.__apiRateLimiter = apiRateLimiter;
