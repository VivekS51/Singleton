import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const earningsLogSchema = new Schema(
  {
    userId: { type: String, required: true },
    symbol: { type: String, required: true, uppercase: true, trim: true },
    earningsDate: { type: String, required: true }, // YYYY-MM-DD
    sentAt: { type: Date, default: () => new Date() },
  },
  {
    timestamps: true,
    collection: "earnings_log",
  }
);

earningsLogSchema.index(
  { userId: 1, symbol: 1, earningsDate: 1 },
  { unique: true }
);

export type EarningsLogDocument = InferSchemaType<typeof earningsLogSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const EarningsLogModel: Model<EarningsLogDocument> =
  (mongoose.models.EarningsLog as Model<EarningsLogDocument> | undefined) ??
  mongoose.model<EarningsLogDocument>("EarningsLog", earningsLogSchema);
