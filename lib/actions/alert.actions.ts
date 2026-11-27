"use server";

import { revalidatePath } from "next/cache";
import { connectToDatabase } from "@/database/mongoose";
import { AlertModel, type AlertDocument } from "@/database/models/alert.model";
import {
  AlertEventModel,
  type AlertEventDocument,
} from "@/database/models/alert-event.model";
import { requireUser } from "@/lib/auth/session";
import { MAX_ACTIVE_ALERTS } from "@/lib/constants";
import { logger } from "@/lib/services/logger";
import {
  createAlertSchema,
  toggleAlertSchema,
  updateAlertSchema,
  type CreateAlertInput,
  type UpdateAlertInput,
} from "@/lib/validators/alert";
import type { ActionResult, AlertDTO, AlertEventDTO } from "@/types";

function serializeAlert(doc: AlertDocument): AlertDTO {
  return {
    id: String(doc._id),
    userId: doc.userId,
    symbol: doc.symbol,
    name: doc.name,
    type: doc.type,
    condition: doc.condition,
    threshold: doc.threshold,
    frequency: doc.frequency,
    cooldownMinutes: doc.cooldownMinutes,
    isActive: doc.isActive,
    lastTriggeredAt: doc.lastTriggeredAt
      ? new Date(doc.lastTriggeredAt).toISOString()
      : undefined,
    triggerCount: doc.triggerCount,
    createdAt: doc.createdAt
      ? new Date(doc.createdAt).toISOString()
      : new Date().toISOString(),
  };
}

function serializeAlertEvent(doc: AlertEventDocument): AlertEventDTO {
  return {
    id: String(doc._id),
    alertId: doc.alertId,
    userId: doc.userId,
    symbol: doc.symbol,
    observedValue: doc.observedValue,
    threshold: doc.threshold,
    emailSent: doc.emailSent,
    triggeredAt: new Date(doc.triggeredAt).toISOString(),
  };
}

export async function createAlert(
  input: CreateAlertInput
): Promise<ActionResult<AlertDTO>> {
  const user = await requireUser();
  const parsed = createAlertSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid alert parameters",
    };
  }

  try {
    await connectToDatabase();
    const activeCount = await AlertModel.countDocuments({
      userId: user.id,
      isActive: true,
    });
    if (activeCount >= MAX_ACTIVE_ALERTS) {
      return {
        success: false,
        error: `Active alert limit of ${MAX_ACTIVE_ALERTS} reached`,
      };
    }

    const created = await AlertModel.create({
      userId: user.id,
      symbol: parsed.data.symbol,
      name: parsed.data.name,
      type: parsed.data.type,
      condition: parsed.data.condition,
      threshold: parsed.data.threshold,
      frequency: parsed.data.frequency,
      cooldownMinutes: parsed.data.cooldownMinutes,
      isActive: true,
    });

    revalidatePath("/alerts");
    return { success: true, data: serializeAlert(created.toObject()) };
  } catch (error) {
    logger.error("createAlert failed", { userId: user.id, error });
    return { success: false, error: "Failed to create alert" };
  }
}

export async function updateAlert(
  input: UpdateAlertInput
): Promise<ActionResult<AlertDTO>> {
  const user = await requireUser();
  const parsed = updateAlertSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid alert update",
    };
  }

  try {
    await connectToDatabase();
    const updated = await AlertModel.findOneAndUpdate(
      { _id: parsed.data.id, userId: user.id },
      {
        $set: {
          symbol: parsed.data.symbol,
          name: parsed.data.name,
          type: parsed.data.type,
          condition: parsed.data.condition,
          threshold: parsed.data.threshold,
          frequency: parsed.data.frequency,
          cooldownMinutes: parsed.data.cooldownMinutes,
        },
      },
      { new: true }
    ).lean();

    if (!updated) {
      return { success: false, error: "Alert not found" };
    }

    revalidatePath("/alerts");
    return { success: true, data: serializeAlert(updated) };
  } catch (error) {
    logger.error("updateAlert failed", { userId: user.id, error });
    return { success: false, error: "Failed to update alert" };
  }
}

export async function toggleAlert(
  input: { id: string; isActive: boolean }
): Promise<ActionResult<AlertDTO>> {
  const user = await requireUser();
  const parsed = toggleAlertSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Invalid toggle request" };
  }

  try {
    await connectToDatabase();
    if (parsed.data.isActive) {
      const activeCount = await AlertModel.countDocuments({
        userId: user.id,
        isActive: true,
        _id: { $ne: parsed.data.id },
      });
      if (activeCount >= MAX_ACTIVE_ALERTS) {
        return {
          success: false,
          error: `Active alert limit of ${MAX_ACTIVE_ALERTS} reached`,
        };
      }
    }

    const updated = await AlertModel.findOneAndUpdate(
      { _id: parsed.data.id, userId: user.id },
      { $set: { isActive: parsed.data.isActive } },
      { new: true }
    ).lean();

    if (!updated) {
      return { success: false, error: "Alert not found" };
    }

    revalidatePath("/alerts");
    return { success: true, data: serializeAlert(updated) };
  } catch (error) {
    logger.error("toggleAlert failed", { userId: user.id, error });
    return { success: false, error: "Failed to toggle alert" };
  }
}

export async function deleteAlert(
  id: string
): Promise<ActionResult<{ id: string }>> {
  const user = await requireUser();
  if (!id.trim()) {
    return { success: false, error: "Alert ID is required" };
  }

  try {
    await connectToDatabase();
    const res = await AlertModel.deleteOne({ _id: id, userId: user.id });
    if (res.deletedCount === 0) {
      return { success: false, error: "Alert not found" };
    }

    revalidatePath("/alerts");
    return { success: true, data: { id } };
  } catch (error) {
    logger.error("deleteAlert failed", { userId: user.id, error });
    return { success: false, error: "Failed to delete alert" };
  }
}

export async function listAlerts(): Promise<ActionResult<AlertDTO[]>> {
  const user = await requireUser();
  try {
    await connectToDatabase();
    const rows = await AlertModel.find({ userId: user.id })
      .sort({ createdAt: -1 })
      .lean();
    return { success: true, data: rows.map(serializeAlert) };
  } catch (error) {
    logger.error("listAlerts failed", { userId: user.id, error });
    return { success: false, error: "Failed to load alerts" };
  }
}

export async function getAlertHistory(): Promise<
  ActionResult<AlertEventDTO[]>
> {
  const user = await requireUser();
  try {
    await connectToDatabase();
    const rows = await AlertEventModel.find({ userId: user.id })
      .sort({ triggeredAt: -1 })
      .limit(50)
      .lean();
    return { success: true, data: rows.map(serializeAlertEvent) };
  } catch (error) {
    logger.error("getAlertHistory failed", { userId: user.id, error });
    return { success: false, error: "Failed to load alert history" };
  }
}
