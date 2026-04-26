import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { Deck } from "@/models/Deck";
import { Card } from "@/models/Card";
import { cardCreateSchema } from "@/lib/validators";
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

  const parsed = cardCreateSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Validation failed", { issues: parsed.error.flatten().fieldErrors });
  }

  await connectDB();
  const deck = await Deck.findOne({ _id: id, userId: auth.userId });
  if (!deck) return notFound("Deck not found");

  const card = await Card.create({
    deckId: deck._id,
    userId: auth.userId,
    front: parsed.data.front,
    back: parsed.data.back,
    source: "manual",
  });

  return NextResponse.json(
    {
      id: card._id.toString(),
      front: card.front,
      back: card.back,
      easeFactor: card.easeFactor,
      interval: card.interval,
      repetitions: card.repetitions,
      dueAt: card.dueAt,
      lastReviewedAt: card.lastReviewedAt,
      source: card.source,
    },
    { status: 201 }
  );
}
