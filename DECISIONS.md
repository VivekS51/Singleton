# Architecture & Design Decisions

This document records architectural choices and how potentially ambiguous requirements were resolved in **Singleton**.

## 1. Environment Validation During `next build` (`lib/env.ts`)
- **Context**: `lib/env.ts` validates all server environment variables with Zod. Next.js 15 imports route modules and server components during `next build`, which can fail in CI or fresh checkouts before `.env` is populated.
- **Decision**: `getEnv()` enforces strict Zod validation at runtime (`dev` / `start`), while allowing build-safe placeholder defaults strictly when `NEXT_PHASE === "phase-production-build"` or `VITEST === "true"`.

## 2. Better Auth + Mongoose Connection Reuse (`lib/auth/auth.ts`)
- **Context**: Better Auth expects a native MongoDB `Db` instance for `mongodbAdapter(db)`.
- **Decision**: `getAuth()` awaits `connectToDatabase()` and reuses `mongoose.connection.db` with `{ transaction: false }`. Disabling multi-document transactions on the adapter ensures full compatibility with standalone MongoDB containers (such as the local `docker-compose.yml` `mongo:7` service without a replica set) as well as Atlas clusters.

## 3. Finnhub `/stock/candle` Fallback (`lib/services/candle-provider.ts`)
- **Context**: Finnhub's free tier may restrict `/stock/candle` (HTTP 403) or return `no_data` outside active sessions.
- **Decision**: Defined a `CandleProvider` interface in `lib/services/candle-provider.ts`. `getCandles()` attempts Finnhub first and falls back to `QuoteAnchoredFallbackCandleProvider` (clearly tagged with `source: "fallback"` and surfaced in the chart UI), making it trivial to plug in Alpha Vantage or Twelve Data later without changing any caller.

## 4. Alert Condition Semantics (`lib/services/alert-evaluator.ts`)
- **Context**: `PERCENT_CHANGE` with condition `BELOW` can be entered by users either as a positive drop magnitude (e.g. `5` meaning "-5% or worse") or an explicit negative number (`-5`).
- **Decision**: In `evaluateAlert()`, `PERCENT_CHANGE` + `BELOW` treats positive thresholds as negated (`<= -threshold`) and negative thresholds directly (`<= threshold`). `VOLUME_SPIKE` evaluates `currentVolume / avgVolume` when `avgVolume` is available, and safely skips (`missing_market_data`) when intraday volume is not supplied by `/quote`.

## 5. Caching & Rate Limiting Seams (`lib/services/cache.ts`, `lib/services/rate-limiter.ts`)
- **Context**: API routes require per-user rate limiting and Finnhub calls require TTL caching.
- **Decision**: Implemented `MemoryLruCache` (with per-endpoint TTLs: 15s quote, 60s candles, 5m search, 10m news, 6h metrics/recommendations/earnings, 24h profile) and `InMemoryTokenBucketRateLimiter` behind a `RateLimiter` interface so Upstash/Redis can be dropped in for multi-instance deployments.

## 6. Inngest v4 Typed Events & Idempotency (`lib/inngest/*`)
- **Context**: Inngest v4 uses `eventType(...)` and `cron(...)` triggers in `createFunction`. Email-sending jobs must never send duplicate emails on retries.
- **Decision**:
  - `send-alert-email` uses `idempotency: "event.data.alertEventId"` plus an atomic `AlertEvent.emailSent` check before/after delivery.
  - `generate-user-digest` checks `DigestLog` and relies on the unique compound index `{ userId: 1, date: 1 }`.
  - `earnings-notifier` checks `EarningsLog` and relies on the unique compound index `{ userId: 1, symbol: 1, earningsDate: 1 }`.

## 7. Offline-Safe Typography (`app/layout.tsx`, `app/globals.css`)
- **Context**: `next/font/google` requires outbound network access to `fonts.googleapis.com` during `next build`.
- **Decision**: Configured clean system sans and monospace font stacks in CSS so builds remain deterministic offline and in restricted CI/sandbox environments.
