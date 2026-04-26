import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { Deck } from "@/models/Deck";
import { Card } from "@/models/Card";
import { deckCreateSchema } from "@/lib/validators";
import { requireUserId, badRequest } from "@/lib/api";

export async function GET() {
  const auth = await requireUserId();
  if (!auth.ok) return auth.response;

  await connectDB();
  const decks = await Deck.find({ userId: auth.userId }).sort({ updatedAt: -1 }).lean();

  // Add card counts + due counts
  const counts = await Card.aggregate<{
    _id: { deckId: string };
    total: number;
    due: number;
  }>([
    { $match: { userId: new Types.ObjectId(auth.userId) } },
    {
      $group: {
        _id: { deckId: "$deckId" },
        total: { $sum: 1 },
        due: {
          $sum: { $cond: [{ $lte: ["$dueAt", new Date()] }, 1, 0] },
        },
      },
    },
  ]);

  const byId = new Map(
    counts.map((c) => [String(c._id.deckId), { total: c.total, due: c.due }])
  );

  return NextResponse.json({
    decks: decks.map((d) => ({
      id: String(d._id),
      title: d.title,
      description: d.description,
      tags: d.tags,
      createdAt: d.createdAt,
      updatedAt: d.updatedAt,
      cardCount: byId.get(String(d._id))?.total ?? 0,
      dueCount: byId.get(String(d._id))?.due ?? 0,
    })),
  });
}

export async function POST(req: Request) {
  const auth = await requireUserId();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return badRequest("Invalid JSON");
  }

  const parsed = deckCreateSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Validation failed", { issues: parsed.error.flatten().fieldErrors });
  }

  await connectDB();
  const deck = await Deck.create({ ...parsed.data, userId: auth.userId });

  return NextResponse.json(
    {
      id: deck._id.toString(),
      title: deck.title,
      description: deck.description,
      tags: deck.tags,
      createdAt: deck.createdAt,
      updatedAt: deck.updatedAt,
    },
    { status: 201 }
  );
}
