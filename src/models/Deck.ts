import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface IDeck {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  title: string;
  description: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

const deckSchema = new Schema<IDeck>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: "", maxlength: 500 },
    tags: { type: [String], default: [] },
  },
  { timestamps: true }
);

deckSchema.index({ userId: 1, updatedAt: -1 });

export const Deck: Model<IDeck> =
  mongoose.models.Deck || mongoose.model<IDeck>("Deck", deckSchema);
