import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { Deck } from "@/models/Deck";
import { Card } from "@/models/Card";
import { aiGenerateSchema } from "@/lib/validators";
import { generateCards } from "@/lib/ai";
import { requireUserId, badRequest, notFound, serverError } from "@/lib/api";

export async function POST(req: Request) {
  const auth = await requireUserId();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return badRequest("Invalid JSON");
  }

  const parsed = aiGenerateSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Validation failed", { issues: parsed.error.flatten().fieldErrors });
  }

  const { source, count, deckId } = parsed.data;

  await connectDB();

  let targetDeckId: string;
  if (deckId) {
    if (!Types.ObjectId.isValid(deckId)) return notFound("Deck not found");
    const deck = await Deck.findOne({ _id: deckId, userId: auth.userId });
    if (!deck) return notFound("Deck not found");
    targetDeckId = String(deck._id);
  } else {
    // Auto-create a deck titled from the first 60 chars of the source
    const titleSeed = source.slice(0, 60).replace(/\s+/g, " ").trim();
    const deck = await Deck.create({
      userId: auth.userId,
      title: titleSeed.length > 0 ? `AI: ${titleSeed}…` : "AI-generated deck",
      description: "Generated from pasted source material",
      tags: ["ai-generated"],
    });
    targetDeckId = String(deck._id);
  }

  let result;
  try {
    result = await generateCards(source, count);
  } catch (err) {
    console.error("[ai/generate]", err);
    return serverError("AI generation failed");
  }

  if (result.cards.length === 0) {
    return badRequest("Could not generate any cards from this source");
  }

  const created = await Card.insertMany(
    result.cards.map((c) => ({
      deckId: targetDeckId,
      userId: auth.userId,
      front: c.front,
      back: c.back,
      source: "ai",
    }))
  );

  return NextResponse.json(
    {
      deckId: targetDeckId,
      provider: result.provider,
      count: created.length,
      cards: created.map((c) => ({
        id: c._id.toString(),
        front: c.front,
        back: c.back,
      })),
    },
    { status: 201 }
  );
}
