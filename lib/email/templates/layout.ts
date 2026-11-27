import { getPublicAppUrl } from "@/lib/env";
import { escapeHtml } from "@/lib/utils";

export function renderEmailLayout(options: {
  title: string;
  preheader: string;
  bodyHtml: string;
}): string {
  const appUrl = getPublicAppUrl().replace(/\/$/, "");
  const settingsUrl = `${appUrl}/settings`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(options.title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#09090b;color:#fafafa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <span style="display:none!important;opacity:0;color:transparent;height:0;width:0;">${escapeHtml(options.preheader)}</span>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#09090b;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#111115;border:1px solid #27272a;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="padding:20px 24px;border-bottom:1px solid #27272a;background-color:#111115;">
              <strong style="font-size:18px;color:#10b981;letter-spacing:-0.02em;">Singleton</strong>
              <span style="font-size:12px;color:#a1a1aa;margin-left:8px;">AI Stock Tracker</span>
            </td>
          </tr>
          <tr>
            <td style="padding:24px;">
              ${options.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:16px 24px;border-top:1px solid #27272a;background-color:#0d0d11;font-size:12px;line-height:1.5;color:#a1a1aa;">
              <p style="margin:0 0 8px 0;">Informational only — not financial advice. Market data may be delayed.</p>
              <p style="margin:0;">
                Manage notifications or unsubscribe in <a href="${escapeHtml(settingsUrl)}" style="color:#10b981;text-decoration:underline;">Settings</a>.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
