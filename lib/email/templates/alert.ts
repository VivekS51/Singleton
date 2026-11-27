import { getPublicAppUrl } from "@/lib/env";
import { escapeHtml } from "@/lib/utils";
import { renderEmailLayout } from "@/lib/email/templates/layout";
import type { AlertCondition, AlertType } from "@/types";

export function buildAlertEmail(params: {
  symbol: string;
  name: string;
  type: AlertType;
  condition: AlertCondition;
  threshold: number;
  observedValue: number;
}) {
  const appUrl = getPublicAppUrl().replace(/\/$/, "");
  const stockUrl = `${appUrl}/stocks/${encodeURIComponent(params.symbol)}`;
  const safeSymbol = escapeHtml(params.symbol);
  const safeName = escapeHtml(params.name);

  const unit =
    params.type === "PRICE"
      ? "$"
      : params.type === "PERCENT_CHANGE"
        ? "%"
        : "x";

  const observedFormatted =
    params.type === "PRICE"
      ? `$${params.observedValue.toFixed(2)}`
      : `${params.observedValue.toFixed(2)}${unit}`;

  const thresholdFormatted =
    params.type === "PRICE"
      ? `$${params.threshold.toFixed(2)}`
      : `${params.threshold.toFixed(2)}${unit}`;

  const html = renderEmailLayout({
    title: `${params.symbol} Alert Triggered`,
    preheader: `${params.symbol} reached ${observedFormatted}`,
    bodyHtml: `
      <h1 style="margin:0 0 8px 0;font-size:20px;color:#fafafa;">Alert Triggered: ${safeSymbol}</h1>
      <p style="margin:0 0 16px 0;font-size:13px;color:#a1a1aa;">${safeName}</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#18181b;border:1px solid #27272a;border-radius:8px;margin-bottom:20px;">
        <tr>
          <td style="padding:12px 16px;font-size:13px;color:#a1a1aa;">Rule</td>
          <td style="padding:12px 16px;font-size:13px;color:#fafafa;text-align:right;font-family:monospace;">${escapeHtml(params.type)} ${escapeHtml(params.condition)} ${escapeHtml(thresholdFormatted)}</td>
        </tr>
        <tr>
          <td style="padding:12px 16px;border-top:1px solid #27272a;font-size:13px;color:#a1a1aa;">Observed Value</td>
          <td style="padding:12px 16px;border-top:1px solid #27272a;font-size:15px;font-weight:700;color:#10b981;text-align:right;font-family:monospace;">${escapeHtml(observedFormatted)}</td>
        </tr>
      </table>
      <a href="${escapeHtml(stockUrl)}" style="display:inline-block;padding:10px 18px;background-color:#10b981;color:#052e16;font-weight:600;font-size:14px;text-decoration:none;border-radius:8px;">
        Inspect ${safeSymbol} Chart
      </a>
    `,
  });

  const text = `Alert Triggered: ${params.symbol} (${params.name})\nRule: ${params.type} ${params.condition} ${thresholdFormatted}\nObserved: ${observedFormatted}\nInspect: ${stockUrl}`;

  return {
    subject: `[Singleton Alert] ${params.symbol} hit ${observedFormatted}`,
    html,
    text,
  };
}
