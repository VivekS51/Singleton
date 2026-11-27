"use server";

import { revalidatePath } from "next/cache";
import { connectToDatabase } from "@/database/mongoose";
import { UserPreferencesModel } from "@/database/models/preferences.model";
import { requireUser } from "@/lib/auth/session";
import { logger } from "@/lib/services/logger";
import {
  updatePreferencesSchema,
  type UpdatePreferencesInput,
} from "@/lib/validators/preferences";
import type { ActionResult, RiskProfile, UserPreferencesDTO } from "@/types";

export async function getPreferences(): Promise<
  ActionResult<UserPreferencesDTO>
> {
  const user = await requireUser();

  try {
    await connectToDatabase();
    let doc = await UserPreferencesModel.findOne({ userId: user.id }).lean();

    if (!doc) {
      const riskRaw = user.riskTolerance;
      const riskProfile: RiskProfile =
        riskRaw === "CONSERVATIVE" ||
        riskRaw === "MODERATE" ||
        riskRaw === "AGGRESSIVE"
          ? riskRaw
          : "MODERATE";

      const created = await UserPreferencesModel.create({
        userId: user.id,
        emailAlerts: true,
        dailyDigest: true,
        earningsNotifications: true,
        digestHourUtc: 13,
        timezone: "America/New_York",
        favoriteIndustries: user.preferredIndustry
          ? [user.preferredIndustry]
          : [],
        riskProfile,
      });
      doc = created.toObject();
    }

    return {
      success: true,
      data: {
        userId: doc.userId,
        emailAlerts: doc.emailAlerts,
        dailyDigest: doc.dailyDigest,
        earningsNotifications: doc.earningsNotifications,
        digestHourUtc: doc.digestHourUtc,
        timezone: doc.timezone,
        favoriteIndustries: doc.favoriteIndustries ?? [],
        riskProfile: doc.riskProfile ?? "MODERATE",
      },
    };
  } catch (error) {
    logger.error("getPreferences failed", { userId: user.id, error });
    return { success: false, error: "Failed to load preferences" };
  }
}

export async function updatePreferences(
  input: UpdatePreferencesInput
): Promise<ActionResult<UserPreferencesDTO>> {
  const user = await requireUser();
  const parsed = updatePreferencesSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid preferences",
    };
  }

  try {
    await connectToDatabase();
    const updated = await UserPreferencesModel.findOneAndUpdate(
      { userId: user.id },
      {
        $set: {
          emailAlerts: parsed.data.emailAlerts,
          dailyDigest: parsed.data.dailyDigest,
          earningsNotifications: parsed.data.earningsNotifications,
          digestHourUtc: parsed.data.digestHourUtc,
          timezone: parsed.data.timezone,
          favoriteIndustries: parsed.data.favoriteIndustries,
          riskProfile: parsed.data.riskProfile,
        },
      },
      { upsert: true, new: true }
    ).lean();

    revalidatePath("/settings");
    revalidatePath("/");

    return {
      success: true,
      data: {
        userId: updated.userId,
        emailAlerts: updated.emailAlerts,
        dailyDigest: updated.dailyDigest,
        earningsNotifications: updated.earningsNotifications,
        digestHourUtc: updated.digestHourUtc,
        timezone: updated.timezone,
        favoriteIndustries: updated.favoriteIndustries ?? [],
        riskProfile: updated.riskProfile ?? "MODERATE",
      },
    };
  } catch (error) {
    logger.error("updatePreferences failed", { userId: user.id, error });
    return { success: false, error: "Failed to save preferences" };
  }
}
