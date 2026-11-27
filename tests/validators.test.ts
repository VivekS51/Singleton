import { describe, expect, it } from "vitest";
import { createAlertSchema } from "@/lib/validators/alert";
import { signUpSchema } from "@/lib/validators/auth";
import { symbolSchema } from "@/lib/validators/stock";

describe("Zod boundary validators", () => {
  it("normalizes valid ticker symbols and rejects invalid ones", () => {
    expect(symbolSchema.parse(" aapl ")).toBe("AAPL");
    expect(symbolSchema.parse("BRK.B")).toBe("BRK.B");
    expect(() => symbolSchema.parse("INVALID SYMBOL!")).toThrow();
  });

  it("validates createAlertSchema boundaries", () => {
    const valid = createAlertSchema.parse({
      symbol: "nvda",
      name: "NVIDIA Corp",
      type: "PRICE",
      condition: "ABOVE",
      threshold: 145,
      frequency: "ALWAYS",
      cooldownMinutes: 30,
    });
    expect(valid.symbol).toBe("NVDA");

    expect(() =>
      createAlertSchema.parse({
        symbol: "NVDA",
        name: "NVIDIA Corp",
        type: "PRICE",
        condition: "ABOVE",
        threshold: 0,
        frequency: "ONCE",
        cooldownMinutes: 60,
      })
    ).toThrow();
  });

  it("validates signUpSchema password length and risk tolerance", () => {
    expect(() =>
      signUpSchema.parse({
        name: "Alex",
        email: "alex@example.com",
        password: "short",
        country: "US",
        investmentGoals: "Growth",
        riskTolerance: "MODERATE",
        preferredIndustry: "Technology",
      })
    ).toThrow();
  });
});
