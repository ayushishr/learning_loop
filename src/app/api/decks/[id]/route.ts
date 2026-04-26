import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { Deck } from "@/models/Deck";
import { Card } from "@/models/Card";
import { ReviewLog } from "@/models/ReviewLog";
import { deckUpdateSchema } from "@/lib/validators";
import { requireUserId, badRequest, notFound } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const auth = await requireUserId();
  if (!auth.ok) return auth.response;
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return notFound();

  await connectDB();
  const deck = await Deck.findOne({ _id: id, userId: auth.userId }).lean();
  if (!deck) return notFound("Deck not found");

  const cards = await Card.find({ deckId: id, userId: auth.userId })
    .sort({ createdAt: 1 })
    .lean();

  return NextResponse.json({
    deck: {
      id: String(deck._id),
      title: deck.title,
      description: deck.description,
      tags: deck.tags,
      createdAt: deck.createdAt,
      updatedAt: deck.updatedAt,
    },
    cards: cards.map((c) => ({
      id: String(c._id),
      front: c.front,
      back: c.back,
      easeFactor: c.easeFactor,
      interval: c.interval,
      repetitions: c.repetitions,
      dueAt: c.dueAt,
      lastReviewedAt: c.lastReviewedAt,
      source: c.source,
      isDue: new Date(c.dueAt).getTime() <= Date.now(),
    })),
  });
}

export async function PATCH(req: Request, { params }: Ctx) {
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

  const parsed = deckUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Validation failed", { issues: parsed.error.flatten().fieldErrors });
  }

  await connectDB();
  const deck = await Deck.findOneAndUpdate(
    { _id: id, userId: auth.userId },
    parsed.data,
    { new: true }
  ).lean();

  if (!deck) return notFound("Deck not found");

  return NextResponse.json({
    id: String(deck._id),
    title: deck.title,
    description: deck.description,
    tags: deck.tags,
    updatedAt: deck.updatedAt,
  });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const auth = await requireUserId();
  if (!auth.ok) return auth.response;
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return notFound();

  await connectDB();
  const deck = await Deck.findOneAndDelete({ _id: id, userId: auth.userId });
  if (!deck) return notFound("Deck not found");

  // Cascade: cards + review logs
  await Promise.all([
    Card.deleteMany({ deckId: id, userId: auth.userId }),
    ReviewLog.deleteMany({ deckId: id, userId: auth.userId }),
  ]);

  return NextResponse.json({ ok: true });
}
