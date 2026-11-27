import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const digestLogSchema = new Schema(
  {
    userId: { type: String, required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    status: {
      type: String,
      enum: ["SENT", "FAILED", "SKIPPED"],
      default: "SENT",
      required: true,
    },
    summary: { type: String, default: "" },
  },
  {
    timestamps: true,
    collection: "digest_log",
  }
);

digestLogSchema.index({ userId: 1, date: 1 }, { unique: true });

export type DigestLogDocument = InferSchemaType<typeof digestLogSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const DigestLogModel: Model<DigestLogDocument> =
  (mongoose.models.DigestLog as Model<DigestLogDocument> | undefined) ??
  mongoose.model<DigestLogDocument>("DigestLog", digestLogSchema);
