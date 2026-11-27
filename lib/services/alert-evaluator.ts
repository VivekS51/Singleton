import type { AlertCondition, AlertFrequency, AlertType } from "@/types";

export interface EvaluatableAlert {
  type: AlertType;
  condition: AlertCondition;
  threshold: number;
  frequency: AlertFrequency;
  cooldownMinutes: number;
  isActive: boolean;
  lastTriggeredAt?: Date | string | null;
  triggerCount: number;
}

export interface AlertMarketSnapshot {
  currentPrice: number;
  percentChange: number;
  currentVolume?: number | null;
  avgVolume?: number | null;
}

export interface AlertEvaluationResult {
  triggered: boolean;
  observedValue: number | null;
  nextIsActive: boolean;
  reason:
    | "triggered"
    | "condition_not_met"
    | "inactive"
    | "already_triggered_once"
    | "daily_limit_reached"
    | "cooldown_active"
    | "missing_market_data";
}

function toUtcDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function canTriggerForFrequency(
  alert: EvaluatableAlert,
  now: Date
): AlertEvaluationResult["reason"] | null {
  if (alert.frequency === "ONCE") {
    if (alert.triggerCount > 0 || alert.lastTriggeredAt) {
      return "already_triggered_once";
    }
    return null;
  }

  if (!alert.lastTriggeredAt) {
    return null;
  }

  const last =
    alert.lastTriggeredAt instanceof Date
      ? alert.lastTriggeredAt
      : new Date(alert.lastTriggeredAt);

  if (Number.isNaN(last.getTime())) {
    return null;
  }

  if (alert.frequency === "DAILY") {
    if (toUtcDayKey(last) === toUtcDayKey(now)) {
      return "daily_limit_reached";
    }
    return null;
  }

  // ALWAYS frequency respects cooldownMinutes
  const elapsedMs = now.getTime() - last.getTime();
  const cooldownMs = Math.max(1, alert.cooldownMinutes) * 60 * 1000;
  if (elapsedMs < cooldownMs) {
    return "cooldown_active";
  }

  return null;
}

function extractObservedValue(
  type: AlertType,
  snapshot: AlertMarketSnapshot
): number | null {
  switch (type) {
    case "PRICE":
      return Number.isFinite(snapshot.currentPrice) && snapshot.currentPrice > 0
        ? snapshot.currentPrice
        : null;
    case "PERCENT_CHANGE":
      return Number.isFinite(snapshot.percentChange)
        ? snapshot.percentChange
        : null;
    case "VOLUME_SPIKE": {
      if (
        snapshot.currentVolume === null ||
        snapshot.currentVolume === undefined ||
        !Number.isFinite(snapshot.currentVolume)
      ) {
        return null;
      }
      if (snapshot.avgVolume && snapshot.avgVolume > 0) {
        return Number((snapshot.currentVolume / snapshot.avgVolume).toFixed(2));
      }
      return snapshot.currentVolume;
    }
  }
}

/**
 * Pure, deterministic alert evaluation function.
 * Used by background alert checks and unit tests.
 */
export function evaluateAlert(
  alert: EvaluatableAlert,
  snapshot: AlertMarketSnapshot,
  now: Date = new Date()
): AlertEvaluationResult {
  if (!alert.isActive) {
    return {
      triggered: false,
      observedValue: null,
      nextIsActive: false,
      reason: "inactive",
    };
  }

  const blockedReason = canTriggerForFrequency(alert, now);
  if (blockedReason) {
    return {
      triggered: false,
      observedValue: null,
      nextIsActive: alert.isActive,
      reason: blockedReason,
    };
  }

  const observedValue = extractObservedValue(alert.type, snapshot);
  if (observedValue === null) {
    return {
      triggered: false,
      observedValue: null,
      nextIsActive: alert.isActive,
      reason: "missing_market_data",
    };
  }

  let matched = false;
  if (alert.type === "PERCENT_CHANGE" && alert.condition === "BELOW") {
    // Support both positive drop magnitude (e.g. 5 => <= -5%) and explicit negative (-5 => <= -5%)
    const effectiveThreshold =
      alert.threshold > 0 ? -alert.threshold : alert.threshold;
    matched = observedValue <= effectiveThreshold;
  } else if (alert.condition === "ABOVE") {
    matched = observedValue >= alert.threshold;
  } else {
    matched = observedValue <= alert.threshold;
  }

  if (!matched) {
    return {
      triggered: false,
      observedValue,
      nextIsActive: alert.isActive,
      reason: "condition_not_met",
    };
  }

  const nextIsActive = alert.frequency === "ONCE" ? false : true;

  return {
    triggered: true,
    observedValue,
    nextIsActive,
    reason: "triggered",
  };
}
