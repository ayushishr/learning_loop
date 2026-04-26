import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { Card } from "@/models/Card";
import { ReviewLog } from "@/models/ReviewLog";
import { reviewSchema } from "@/lib/validators";
import { applyReview } from "@/lib/sm2";
import { requireUserId, badRequest, notFound } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const auth = await requireUserId();
  if (!auth.ok) return auth.response;
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return notFound();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return badRequest("Invalid JSON");
  }

  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Validation failed", { issues: parsed.error.flatten().fieldErrors });
  }

  await connectDB();
  const card = await Card.findOne({ _id: id, userId: auth.userId });
  if (!card) return notFound("Card not found");

  const next = applyReview({
    easeFactor: card.easeFactor,
    interval: card.interval,
    repetitions: card.repetitions,
    grade: parsed.data.grade,
  });

  card.easeFactor = next.easeFactor;
  card.interval = next.interval;
  card.repetitions = next.repetitions;
  card.dueAt = next.dueAt;
  card.lastReviewedAt = new Date();
  await card.save();

  await ReviewLog.create({
    userId: auth.userId,
    deckId: card.deckId,
    cardId: card._id,
    grade: parsed.data.grade,
    easeFactor: next.easeFactor,
    interval: next.interval,
  });

  return NextResponse.json({
    id: String(card._id),
    easeFactor: card.easeFactor,
    interval: card.interval,
    repetitions: card.repetitions,
    dueAt: card.dueAt,
  });
}
