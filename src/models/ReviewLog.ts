import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface IReviewLog {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  deckId: Types.ObjectId;
  cardId: Types.ObjectId;
  grade: "again" | "hard" | "good" | "easy";
  /** EF *after* the review */
  easeFactor: number;
  /** Interval (days) *after* the review */
  interval: number;
  reviewedAt: Date;
}

const reviewLogSchema = new Schema<IReviewLog>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    deckId: { type: Schema.Types.ObjectId, ref: "Deck", required: true, index: true },
    cardId: { type: Schema.Types.ObjectId, ref: "Card", required: true, index: true },
    grade: { type: String, enum: ["again", "hard", "good", "easy"], required: true },
    easeFactor: { type: Number, required: true },
    interval: { type: Number, required: true },
    reviewedAt: { type: Date, default: () => new Date(), index: true },
  },
  { timestamps: false }
);

reviewLogSchema.index({ userId: 1, reviewedAt: -1 });

export const ReviewLog: Model<IReviewLog> =
  mongoose.models.ReviewLog || mongoose.model<IReviewLog>("ReviewLog", reviewLogSchema);
