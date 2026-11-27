import { describe, expect, it } from "vitest";
import { buildAlertEmail } from "@/lib/email/templates/alert";
import { buildDailyDigestEmail } from "@/lib/email/templates/daily-digest";
import { buildEarningsEmail } from "@/lib/email/templates/earnings";
import { buildWelcomeEmail } from "@/lib/email/templates/welcome";

describe("Email templates", () => {
  it("escapes user-provided HTML in welcome email and includes settings link", () => {
    const email = buildWelcomeEmail({
      name: '<script>alert("xss")</script>',
      intro: "Ready to track markets.",
      preferredIndustry: "Semiconductors",
    });

    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;");
    expect(email.html).toContain("/settings");
    expect(email.text).toContain("Ready to track markets.");
  });

  it("renders alert email with formatted values", () => {
    const email = buildAlertEmail({
      symbol: "AAPL",
      name: "Apple Inc.",
      type: "PRICE",
      condition: "ABOVE",
      threshold: 225,
      observedValue: 228.4,
    });

    expect(email.subject).toContain("AAPL");
    expect(email.html).toContain("$228.40");
    expect(email.html).toContain("$225.00");
    expect(email.html).toContain("not financial advice");
  });

  it("renders daily digest email with insights and watch items", () => {
    const email = buildDailyDigestEmail({
      name: "Alex",
      date: "2026-11-27",
      digest: {
        marketOverview: "Equities finished mixed.",
        watchlistInsights: [
          { symbol: "NVDA", summary: "Strong momentum.", sentiment: "BULLISH" },
        ],
        whatToWatch: ["CPI print tomorrow"],
      },
    });

    expect(email.html).toContain("NVDA");
    expect(email.html).toContain("CPI print tomorrow");
  });

  it("renders earnings email safely", () => {
    const email = buildEarningsEmail({
      symbol: "MSFT",
      earningsDate: "2026-11-30",
      hour: "amc",
      epsEstimate: 3.12,
      aiBrief: "Cloud growth remains in focus.",
    });

    expect(email.subject).toContain("MSFT");
    expect(email.html).toContain("$3.12");
  });
});
