import { getPublicAppUrl } from "@/lib/env";
import { escapeHtml } from "@/lib/utils";
import { renderEmailLayout } from "@/lib/email/templates/layout";
import type { DailyDigestContent } from "@/types";

export function buildDailyDigestEmail(params: {
  name: string;
  date: string;
  digest: DailyDigestContent;
}) {
  const appUrl = getPublicAppUrl().replace(/\/$/, "");
  const safeName = escapeHtml(params.name);
  const safeOverview = escapeHtml(params.digest.marketOverview);

  const insightsHtml = params.digest.watchlistInsights
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #27272a;">
          <div style="margin-bottom:4px;">
            <strong style="font-family:monospace;color:#fafafa;">${escapeHtml(item.symbol)}</strong>
            <span style="margin-left:8px;font-size:11px;padding:2px 6px;border-radius:4px;background-color:#27272a;color:#d4d4d8;">${escapeHtml(item.sentiment)}</span>
          </div>
          <p style="margin:0;font-size:13px;line-height:1.5;color:#d4d4d8;">${escapeHtml(item.summary)}</p>
        </td>
      </tr>`
    )
    .join("");

  const watchHtml = params.digest.whatToWatch
    .map(
      (point) =>
        `<li style="margin:0 0 6px 0;font-size:13px;color:#d4d4d8;">${escapeHtml(point)}</li>`
    )
    .join("");

  const html = renderEmailLayout({
    title: `Singleton Daily Market Digest — ${params.date}`,
    preheader: params.digest.marketOverview.slice(0, 110),
    bodyHtml: `
      <h1 style="margin:0 0 6px 0;font-size:20px;color:#fafafa;">Daily Market Digest</h1>
      <p style="margin:0 0 16px 0;font-size:12px;color:#a1a1aa;">Prepared for ${safeName} • ${escapeHtml(params.date)}</p>
      <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:#e4e4e7;">${safeOverview}</p>
      ${
        insightsHtml
          ? `<h2 style="margin:0 0 8px 0;font-size:14px;text-transform:uppercase;letter-spacing:0.04em;color:#10b981;">Watchlist Insights</h2>
             <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">${insightsHtml}</table>`
          : ""
      }
      ${
        watchHtml
          ? `<h2 style="margin:0 0 8px 0;font-size:14px;text-transform:uppercase;letter-spacing:0.04em;color:#10b981;">What to Watch</h2>
             <ul style="margin:0 0 20px 0;padding-left:18px;">${watchHtml}</ul>`
          : ""
      }
      <a href="${escapeHtml(appUrl)}" style="display:inline-block;padding:10px 18px;background-color:#10b981;color:#052e16;font-weight:600;font-size:14px;text-decoration:none;border-radius:8px;">
        View Live Dashboard
      </a>
    `,
  });

  const text = [
    `Singleton Daily Market Digest (${params.date})`,
    `Hi ${params.name},`,
    "",
    params.digest.marketOverview,
    "",
    ...params.digest.watchlistInsights.map(
      (i) => `- ${i.symbol} [${i.sentiment}]: ${i.summary}`
    ),
    "",
    "What to Watch:",
    ...params.digest.whatToWatch.map((w) => `* ${w}`),
  ].join("\n");

  return {
    subject: `Singleton Daily Market Digest — ${params.date}`,
    html,
    text,
  };
}
