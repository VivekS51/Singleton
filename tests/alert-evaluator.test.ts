import { describe, expect, it } from "vitest";
import {
  evaluateAlert,
  type EvaluatableAlert,
} from "@/lib/services/alert-evaluator";

const baseAlert: EvaluatableAlert = {
  type: "PRICE",
  condition: "ABOVE",
  threshold: 200,
  frequency: "ONCE",
  cooldownMinutes: 60,
  isActive: true,
  lastTriggeredAt: null,
  triggerCount: 0,
};

describe("evaluateAlert", () => {
  it("triggers PRICE ABOVE and deactivates ONCE alerts", () => {
    const res = evaluateAlert(baseAlert, {
      currentPrice: 205,
      percentChange: 1.5,
    });
    expect(res.triggered).toBe(true);
    expect(res.observedValue).toBe(205);
    expect(res.nextIsActive).toBe(false);
  });

  it("does not trigger when PRICE ABOVE is below threshold", () => {
    const res = evaluateAlert(baseAlert, {
      currentPrice: 199.99,
      percentChange: -0.5,
    });
    expect(res.triggered).toBe(false);
    expect(res.reason).toBe("condition_not_met");
    expect(res.nextIsActive).toBe(true);
  });

  it("evaluates PRICE BELOW correctly", () => {
    const res = evaluateAlert(
      { ...baseAlert, condition: "BELOW", threshold: 150, frequency: "ALWAYS" },
      { currentPrice: 148, percentChange: -2.0 }
    );
    expect(res.triggered).toBe(true);
    expect(res.nextIsActive).toBe(true);
  });

  it("evaluates PERCENT_CHANGE ABOVE (gain) and BELOW (drop)", () => {
    const gainRes = evaluateAlert(
      {
        ...baseAlert,
        type: "PERCENT_CHANGE",
        condition: "ABOVE",
        threshold: 5,
      },
      { currentPrice: 105, percentChange: 5.2 }
    );
    expect(gainRes.triggered).toBe(true);

    const dropRes = evaluateAlert(
      {
        ...baseAlert,
        type: "PERCENT_CHANGE",
        condition: "BELOW",
        threshold: 4,
      },
      { currentPrice: 95, percentChange: -4.5 }
    );
    expect(dropRes.triggered).toBe(true);
  });

  it("evaluates VOLUME_SPIKE using ratio to avgVolume", () => {
    const res = evaluateAlert(
      {
        ...baseAlert,
        type: "VOLUME_SPIKE",
        condition: "ABOVE",
        threshold: 2.0,
      },
      {
        currentPrice: 120,
        percentChange: 1.0,
        currentVolume: 2_500_000,
        avgVolume: 1_000_000,
      }
    );
    expect(res.triggered).toBe(true);
    expect(res.observedValue).toBe(2.5);
  });

  it("blocks inactive alerts and already-triggered ONCE alerts", () => {
    expect(
      evaluateAlert(
        { ...baseAlert, isActive: false },
        { currentPrice: 250, percentChange: 2 }
      ).reason
    ).toBe("inactive");

    expect(
      evaluateAlert(
        { ...baseAlert, triggerCount: 1, lastTriggeredAt: new Date() },
        { currentPrice: 250, percentChange: 2 }
      ).reason
    ).toBe("already_triggered_once");
  });

  it("enforces DAILY frequency within the same UTC day", () => {
    const now = new Date("2026-11-27T15:00:00Z");
    const sameDay = evaluateAlert(
      {
        ...baseAlert,
        frequency: "DAILY",
        lastTriggeredAt: new Date("2026-11-27T13:45:00Z"),
        triggerCount: 1,
      },
      { currentPrice: 220, percentChange: 3 },
      now
    );
    expect(sameDay.triggered).toBe(false);
    expect(sameDay.reason).toBe("daily_limit_reached");

    const nextDay = evaluateAlert(
      {
        ...baseAlert,
        frequency: "DAILY",
        lastTriggeredAt: new Date("2026-11-26T20:00:00Z"),
        triggerCount: 1,
      },
      { currentPrice: 220, percentChange: 3 },
      now
    );
    expect(nextDay.triggered).toBe(true);
  });

  it("enforces ALWAYS cooldownMinutes boundary", () => {
    const now = new Date("2026-11-27T15:00:00Z");
    const withinCooldown = evaluateAlert(
      {
        ...baseAlert,
        frequency: "ALWAYS",
        cooldownMinutes: 60,
        lastTriggeredAt: new Date("2026-11-27T14:30:00Z"),
        triggerCount: 2,
      },
      { currentPrice: 220, percentChange: 3 },
      now
    );
    expect(withinCooldown.triggered).toBe(false);
    expect(withinCooldown.reason).toBe("cooldown_active");

    const afterCooldown = evaluateAlert(
      {
        ...baseAlert,
        frequency: "ALWAYS",
        cooldownMinutes: 60,
        lastTriggeredAt: new Date("2026-11-27T13:59:00Z"),
        triggerCount: 2,
      },
      { currentPrice: 220, percentChange: 3 },
      now
    );
    expect(afterCooldown.triggered).toBe(true);
  });
});
