import { getPublicAppUrl } from "@/lib/env";
import { escapeHtml } from "@/lib/utils";
import { renderEmailLayout } from "@/lib/email/templates/layout";

export function buildWelcomeEmail(params: {
  name: string;
  intro: string;
  preferredIndustry: string;
}) {
  const appUrl = getPublicAppUrl().replace(/\/$/, "");
  const safeName = escapeHtml(params.name);
  const safeIntro = escapeHtml(params.intro);
  const safeIndustry = escapeHtml(params.preferredIndustry);

  const html = renderEmailLayout({
    title: "Welcome to Singleton",
    preheader: "Your AI-powered stock market workspace is ready.",
    bodyHtml: `
      <h1 style="margin:0 0 12px 0;font-size:22px;color:#fafafa;">Welcome, ${safeName}</h1>
      <p style="margin:0 0 16px 0;font-size:14px;line-height:1.6;color:#d4d4d8;">${safeIntro}</p>
      <p style="margin:0 0 20px 0;font-size:13px;color:#a1a1aa;">
        Focus sector: <strong style="color:#fafafa;">${safeIndustry}</strong>
      </p>
      <a href="${escapeHtml(appUrl)}" style="display:inline-block;padding:10px 18px;background-color:#10b981;color:#052e16;font-weight:600;font-size:14px;text-decoration:none;border-radius:8px;">
        Open Dashboard
      </a>
    `,
  });

  const text = `Welcome to Singleton, ${params.name}!\n\n${params.intro}\nFocus sector: ${params.preferredIndustry}\nOpen Dashboard: ${appUrl}\nManage preferences: ${appUrl}/settings`;

  return {
    subject: "Welcome to Singleton — Your AI Stock Tracker",
    html,
    text,
  };
}
