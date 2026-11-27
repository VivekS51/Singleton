export const APP_NAME = "Singleton";
export const APP_TAGLINE = "AI-Powered Stock Market Tracker";

export const MAX_WATCHLIST_ITEMS = 50;
export const MAX_ACTIVE_ALERTS = 25;
export const DEFAULT_ALERT_COOLDOWN_MINUTES = 60;
export const MAX_SEARCH_RESULTS = 20;

export const MARKET_INDICES = [
  { symbol: "SPY", name: "S&P 500 ETF", label: "S&P 500" },
  { symbol: "QQQ", name: "Nasdaq-100 ETF", label: "Nasdaq 100" },
  { symbol: "DIA", name: "Dow Jones ETF", label: "Dow Jones" },
] as const;

export const POPULAR_SYMBOLS = [
  "AAPL",
  "MSFT",
  "NVDA",
  "GOOGL",
  "AMZN",
  "META",
  "TSLA",
  "AMD",
] as const;

export const INVESTMENT_GOALS = [
  "Long-term Wealth",
  "Growth Investing",
  "Dividend Income",
  "Active Swing Trading",
  "Retirement Planning",
] as const;

export const RISK_TOLERANCES = [
  "CONSERVATIVE",
  "MODERATE",
  "AGGRESSIVE",
] as const;

export const PREFERRED_INDUSTRIES = [
  "Technology",
  "Healthcare",
  "Financials",
  "Energy",
  "Consumer Discretionary",
  "Industrials",
  "Semiconductors",
  "Clean Energy",
] as const;

export const CHART_RANGES = ["1D", "1W", "1M", "3M", "1Y", "5Y"] as const;
export type ChartRange = (typeof CHART_RANGES)[number];

export const CACHE_TTL_MS = {
  QUOTE: 15 * 1000,
  CANDLES: 60 * 1000,
  PROFILE: 24 * 60 * 60 * 1000,
  METRICS: 6 * 60 * 60 * 1000,
  NEWS: 10 * 60 * 1000,
  SEARCH: 5 * 60 * 1000,
  RECOMMENDATIONS: 6 * 60 * 60 * 1000,
  EARNINGS: 6 * 60 * 60 * 1000,
} as const;
