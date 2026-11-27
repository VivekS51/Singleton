import { getPublicAppUrl } from "@/lib/env";
import { escapeHtml } from "@/lib/utils";
import { renderEmailLayout } from "@/lib/email/templates/layout";

export function buildEarningsEmail(params: {
  symbol: string;
  earningsDate: string;
  hour: string;
  epsEstimate: number | null;
  aiBrief: string;
}) {
  const appUrl = getPublicAppUrl().replace(/\/$/, "");
  const stockUrl = `${appUrl}/stocks/${encodeURIComponent(params.symbol)}`;
  const safeSymbol = escapeHtml(params.symbol);
  const safeBrief = escapeHtml(params.aiBrief);
  const estText =
    params.epsEstimate !== null ? `$${params.epsEstimate.toFixed(2)}` : "N/A";

  const html = renderEmailLayout({
    title: `Upcoming Earnings: ${params.symbol}`,
    preheader: `${params.symbol} reports on ${params.earningsDate}`,
    bodyHtml: `
      <h1 style="margin:0 0 8px 0;font-size:20px;color:#fafafa;">Upcoming Earnings: ${safeSymbol}</h1>
      <p style="margin:0 0 16px 0;font-size:13px;color:#a1a1aa;">
        Scheduled: <strong style="color:#fafafa;">${escapeHtml(params.earningsDate)}</strong>
        ${params.hour ? ` (${escapeHtml(params.hour.toUpperCase())})` : ""} • Consensus EPS Est: <strong style="color:#fafafa;">${escapeHtml(estText)}</strong>
      </p>
      <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:#d4d4d8;">${safeBrief}</p>
      <a href="${escapeHtml(stockUrl)}" style="display:inline-block;padding:10px 18px;background-color:#10b981;color:#052e16;font-weight:600;font-size:14px;text-decoration:none;border-radius:8px;">
        View ${safeSymbol} Earnings &amp; Chart
      </a>
    `,
  });

  const text = `Upcoming Earnings: ${params.symbol}\nDate: ${params.earningsDate}\nEPS Estimate: ${estText}\n\n${params.aiBrief}\nView: ${stockUrl}`;

  return {
    subject: `[Singleton Earnings] ${params.symbol} reports ${params.earningsDate}`,
    html,
    text,
  };
}
