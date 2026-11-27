import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const userPreferencesSchema = new Schema(
  {
    userId: { type: String, required: true, unique: true },
    emailAlerts: { type: Boolean, default: true },
    dailyDigest: { type: Boolean, default: true },
    earningsNotifications: { type: Boolean, default: true },
    digestHourUtc: { type: Number, default: 13, min: 0, max: 23 },
    timezone: { type: String, default: "America/New_York" },
    favoriteIndustries: { type: [String], default: [] },
    riskProfile: {
      type: String,
      enum: ["CONSERVATIVE", "MODERATE", "AGGRESSIVE"],
      default: "MODERATE",
    },
  },
  {
    timestamps: true,
    collection: "user_preferences",
  }
);

export type UserPreferencesDocument = InferSchemaType<
  typeof userPreferencesSchema
> & {
  _id: mongoose.Types.ObjectId;
};

export const UserPreferencesModel: Model<UserPreferencesDocument> =
  (mongoose.models.UserPreferences as
    | Model<UserPreferencesDocument>
    | undefined) ??
  mongoose.model<UserPreferencesDocument>(
    "UserPreferences",
    userPreferencesSchema
  );
