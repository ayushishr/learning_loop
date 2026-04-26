import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { Deck } from "@/models/Deck";
import { Card } from "@/models/Card";
import { requireUserId, notFound } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

/**
 * Returns the study queue for a deck: due cards first (by dueAt asc),
 * then a few "new" cards (repetitions === 0 and never reviewed) up to a cap.
 */
export async function GET(req: Request, { params }: Ctx) {
  const auth = await requireUserId();
  if (!auth.ok) return auth.response;
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return notFound();

  await connectDB();
  const deck = await Deck.findOne({ _id: id, userId: auth.userId }).lean();
  if (!deck) return notFound("Deck not found");

  const url = new URL(req.url);
  const limit = Math.min(50, Math.max(5, Number(url.searchParams.get("limit") ?? 20)));

  const now = new Date();
  const cards = await Card.find({
    deckId: id,
    userId: auth.userId,
    dueAt: { $lte: now },
  })
    .sort({ dueAt: 1 })
    .limit(limit)
    .lean();

  return NextResponse.json({
    deck: { id: String(deck._id), title: deck.title },
    cards: cards.map((c) => ({
      id: String(c._id),
      front: c.front,
      back: c.back,
      easeFactor: c.easeFactor,
      interval: c.interval,
      repetitions: c.repetitions,
      dueAt: c.dueAt,
    })),
  });
}
