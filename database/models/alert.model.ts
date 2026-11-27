import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const alertSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    symbol: { type: String, required: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["PRICE", "PERCENT_CHANGE", "VOLUME_SPIKE"],
      required: true,
    },
    condition: {
      type: String,
      enum: ["ABOVE", "BELOW"],
      required: true,
    },
    threshold: { type: Number, required: true },
    frequency: {
      type: String,
      enum: ["ONCE", "DAILY", "ALWAYS"],
      default: "ONCE",
      required: true,
    },
    cooldownMinutes: { type: Number, default: 60, min: 1 },
    isActive: { type: Boolean, default: true },
    lastTriggeredAt: { type: Date },
    triggerCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    collection: "alert",
  }
);

alertSchema.index({ isActive: 1, symbol: 1 });
alertSchema.index({ userId: 1 });

export type AlertDocument = InferSchemaType<typeof alertSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const AlertModel: Model<AlertDocument> =
  (mongoose.models.Alert as Model<AlertDocument> | undefined) ??
  mongoose.model<AlertDocument>("Alert", alertSchema);
