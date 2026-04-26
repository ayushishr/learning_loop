import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface ICard {
  _id: Types.ObjectId;
  deckId: Types.ObjectId;
  userId: Types.ObjectId;
  front: string;
  back: string;
  // SRS state
  easeFactor: number;
  interval: number;
  repetitions: number;
  dueAt: Date;
  lastReviewedAt: Date | null;
  source: "manual" | "ai";
  createdAt: Date;
  updatedAt: Date;
}

const cardSchema = new Schema<ICard>(
  {
    deckId: { type: Schema.Types.ObjectId, ref: "Deck", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    front: { type: String, required: true, maxlength: 2000 },
    back: { type: String, required: true, maxlength: 2000 },
    easeFactor: { type: Number, default: 2.5 },
    interval: { type: Number, default: 0 },
    repetitions: { type: Number, default: 0 },
    dueAt: { type: Date, default: () => new Date(), index: true },
    lastReviewedAt: { type: Date, default: null },
    source: { type: String, enum: ["manual", "ai"], default: "manual" },
  },
  { timestamps: true }
);

cardSchema.index({ userId: 1, dueAt: 1 });
cardSchema.index({ deckId: 1, dueAt: 1 });

export const Card: Model<ICard> =
  mongoose.models.Card || mongoose.model<ICard>("Card", cardSchema);
