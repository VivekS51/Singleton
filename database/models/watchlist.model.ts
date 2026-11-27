import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const watchlistSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    symbol: { type: String, required: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    exchange: { type: String, trim: true },
    addedAt: { type: Date, default: () => new Date() },
  },
  {
    timestamps: true,
    collection: "watchlist",
  }
);

watchlistSchema.index({ userId: 1, symbol: 1 }, { unique: true });

export type WatchlistDocument = InferSchemaType<typeof watchlistSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const WatchlistModel: Model<WatchlistDocument> =
  (mongoose.models.Watchlist as Model<WatchlistDocument> | undefined) ??
  mongoose.model<WatchlistDocument>("Watchlist", watchlistSchema);
