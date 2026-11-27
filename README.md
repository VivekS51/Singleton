# Singleton — AI-Powered Stock Market Tracker

Singleton is a full-stack equity tracking platform built with Next.js 15 (App Router), React 19, TypeScript (strict), MongoDB/Mongoose, Better Auth, Finnhub, Google Gemini (`@google/genai`), Nodemailer, and Inngest.

> **Disclaimer**: Market quotes, charts, alerts, and AI-generated digests are informational only and do not constitute financial advice.

## Architecture

```
Client (RSC + Client Components)
   │  Server Actions / fetch
   ▼
Next.js App (App Router)
   ├── /api/auth/[...all]      → Better Auth handler (HTTP-only cookies)
   ├── /api/inngest            → Inngest serve endpoint
   ├── /api/stocks/*           → Authenticated, rate-limited read-only JSON routes
   └── Server Actions          → Watchlist, Alerts, Preferences, Stock snapshots
   │
   ├── MongoDB (Mongoose models + Better Auth collections)
   └── Inngest Events/Crons ───► Finnhub / Gemini / Nodemailer
```

## Features

- **Authentication**: Email & password sign-up/sign-in (Better Auth + MongoDB adapter) with investment goal, risk tolerance, and industry onboarding fields; cookie-only Edge middleware protection.
- **Stock Search & Detail**: `Ctrl/Cmd+K` global command palette, interactive `lightweight-charts` line/candlestick charts across `1D | 1W | 1M | 3M | 1Y | 5Y` ranges, key metrics, analyst recommendations, earnings history, and company news.
- **Watchlist**: Up to 50 tracked symbols per user, enriched with live quotes, sparklines, sector filtering, and multi-column sorting.
- **Price & Market Alerts**: Up to 25 active rules per user (`PRICE`, `PERCENT_CHANGE`, `VOLUME_SPIKE`) with `ONCE`, `DAILY`, and `ALWAYS` (cooldown-throttled) frequencies and an `AlertEvent` audit trail.
- **Background Jobs (Inngest)**:
  - `send-welcome-email` (`app/user.created`)
  - `check-price-alerts` (cron `*/5 * * * 1-5`, US market hours 13:30–21:00 UTC)
  - `send-alert-email` (`app/alert.triggered`, idempotent)
  - `daily-market-digest` (hourly cron fanning out by `digestHourUtc`)
  - `generate-user-digest` (`app/digest.requested`, Gemini-powered, deduped via `DigestLog`)
  - `earnings-notifier` (daily 12:00 UTC cron checking 3-day upcoming earnings against watchlists, deduped via `EarningsLog`)

## Setup

### 1. Prerequisites
- Node.js 20+ and `pnpm`
- Docker (for local MongoDB) or a MongoDB Atlas URI
- API keys: [Finnhub](https://finnhub.io/), [Google AI Studio (Gemini)](https://aistudio.google.com/), and SMTP credentials

### 2. Install Dependencies
```bash
pnpm install
```

### 3. Start Local MongoDB
```bash
docker compose up -d
```

### 4. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in values:
```bash
cp .env.example .env.local
```

| Variable | Description |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string (e.g. `mongodb://127.0.0.1:27017/singleton`) |
| `BETTER_AUTH_SECRET` | Random secret (`>= 16` chars, e.g. `openssl rand -base64 32`) |
| `BETTER_AUTH_URL` | App URL (`http://localhost:3000`) |
| `NEXT_PUBLIC_APP_URL` | Public base URL (`http://localhost:3000`) |
| `FINNHUB_API_KEY` | Finnhub REST API token |
| `GEMINI_API_KEY` | Google Gemini API key |
| `GEMINI_MODEL` | Model name (default `gemini-2.5-flash`) |
| `INNGEST_EVENT_KEY` | Inngest event key (optional in local Inngest dev) |
| `INNGEST_SIGNING_KEY` | Inngest signing key (required in production) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Outbound SMTP configuration |
| `EMAIL_FROM` | Sender header (`"Singleton <no-reply@yourdomain.com>"`) |
| `CRON_SECRET` | Optional shared secret for manual trigger routes |

### 5. Run the App & Inngest Locally
In terminal 1:
```bash
pnpm dev
```
In terminal 2:
```bash
pnpm dev:inngest
```
Open the Inngest Dev Server UI (typically `http://localhost:8288`) and verify it discovers `/api/inngest` with all 6 functions.

## Testing Cron Functions & Events Manually

1. **Inngest Dev UI (`http://localhost:8288`)**:
   - Open the **Functions** tab, select any cron function (`check-price-alerts`, `daily-market-digest`, `earnings-notifier`), and click **Invoke** to trigger it immediately.
   - Open **Send Event** to dispatch test payloads such as `app/user.created`, `app/alert.triggered`, or `app/digest.requested`.
2. **Unit Tests (Vitest)**:
   ```bash
   pnpm test
   ```
3. **Typecheck, Lint, and Production Build**:
   ```bash
   pnpm typecheck
   pnpm lint
   pnpm build
   ```
