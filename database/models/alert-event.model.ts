import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const alertEventSchema = new Schema(
  {
    alertId: { type: String, required: true, index: true },
    userId: { type: String, required: true },
    symbol: { type: String, required: true, uppercase: true, trim: true },
    observedValue: { type: Number, required: true },
    threshold: { type: Number, required: true },
    emailSent: { type: Boolean, default: false },
    triggeredAt: { type: Date, default: () => new Date(), required: true },
  },
  {
    timestamps: true,
    collection: "alert_event",
  }
);

alertEventSchema.index({ userId: 1, triggeredAt: -1 });

export type AlertEventDocument = InferSchemaType<typeof alertEventSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const AlertEventModel: Model<AlertEventDocument> =
  (mongoose.models.AlertEvent as Model<AlertEventDocument> | undefined) ??
  mongoose.model<AlertEventDocument>("AlertEvent", alertEventSchema);
