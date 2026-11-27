export type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

export interface StockSearchResult {
  symbol: string;
  description: string;
  displaySymbol: string;
  type: string;
}

export interface StockQuote {
  symbol: string;
  currentPrice: number;
  change: number;
  percentChange: number;
  high: number;
  low: number;
  open: number;
  previousClose: number;
  timestamp: number;
}

export interface CandlePoint {
  time: number; // Unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface StockCandles {
  symbol: string;
  resolution: string;
  points: CandlePoint[];
  source: "finnhub" | "fallback";
}

export interface CompanyProfile {
  symbol: string;
  name: string;
  exchange: string;
  finnhubIndustry: string;
  country: string;
  currency: string;
  marketCapitalization: number;
  shareOutstanding: number;
  logo: string;
  weburl: string;
  ipo: string;
}

export interface CompanyMetrics {
  peBasicExclExtraTTM: number | null;
  epsBasicExclExtraItemsTTM: number | null;
  week52High: number | null;
  week52Low: number | null;
  marketCapitalization: number | null;
  beta: number | null;
  dividendYieldIndicatedAnnual: number | null;
  avgVolume10Day: number | null;
}

export interface NewsArticle {
  id: number;
  category: string;
  datetime: number;
  headline: string;
  image: string;
  related: string;
  source: string;
  summary: string;
  url: string;
}

export interface RecommendationTrend {
  buy: number;
  hold: number;
  period: string;
  sell: number;
  strongBuy: number;
  strongSell: number;
  symbol: string;
}

export interface EarningsCalendarItem {
  date: string;
  epsActual: number | null;
  epsEstimate: number | null;
  hour: string;
  quarter: number | null;
  revenueActual: number | null;
  revenueEstimate: number | null;
  symbol: string;
  year: number | null;
}

export interface EarningsSurprise {
  actual: number | null;
  estimate: number | null;
  period: string;
  quarter: number;
  surprise: number | null;
  surprisePercent: number | null;
  symbol: string;
  year: number;
}

export type SentimentLabel = "BULLISH" | "BEARISH" | "NEUTRAL";

export interface NewsSummaryResult {
  headline: string;
  summary: string;
  sentiment: SentimentLabel;
  score: number;
  keyPoints: string[];
}

export interface DailyDigestContent {
  marketOverview: string;
  watchlistInsights: Array<{
    symbol: string;
    summary: string;
    sentiment: SentimentLabel;
  }>;
  whatToWatch: string[];
}

export type AlertType = "PRICE" | "PERCENT_CHANGE" | "VOLUME_SPIKE";
export type AlertCondition = "ABOVE" | "BELOW";
export type AlertFrequency = "ONCE" | "DAILY" | "ALWAYS";
export type RiskProfile = "CONSERVATIVE" | "MODERATE" | "AGGRESSIVE";

export interface WatchlistItemDTO {
  id: string;
  userId: string;
  symbol: string;
  name: string;
  exchange?: string;
  addedAt: string;
  quote?: StockQuote | null;
  industry?: string | null;
  marketCap?: number | null;
  sparkline?: number[];
}

export interface AlertDTO {
  id: string;
  userId: string;
  symbol: string;
  name: string;
  type: AlertType;
  condition: AlertCondition;
  threshold: number;
  frequency: AlertFrequency;
  cooldownMinutes: number;
  isActive: boolean;
  lastTriggeredAt?: string;
  triggerCount: number;
  createdAt: string;
}

export interface AlertEventDTO {
  id: string;
  alertId: string;
  userId: string;
  symbol: string;
  observedValue: number;
  threshold: number;
  emailSent: boolean;
  triggeredAt: string;
}

export interface UserPreferencesDTO {
  userId: string;
  emailAlerts: boolean;
  dailyDigest: boolean;
  earningsNotifications: boolean;
  digestHourUtc: number;
  timezone: string;
  favoriteIndustries: string[];
  riskProfile?: RiskProfile;
}
