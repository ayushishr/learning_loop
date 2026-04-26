import { Types } from "mongoose";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Deck } from "@/models/Deck";
import { Card } from "@/models/Card";
import { StudySession } from "@/components/StudySession";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function StudyPage({ params }: Props) {
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) notFound();

  const session = await auth();
  await connectDB();
  const deck = await Deck.findOne({ _id: id, userId: session!.user.id }).lean();
  if (!deck) notFound();

  const cards = await Card.find({
    deckId: id,
    userId: session!.user.id,
    dueAt: { $lte: new Date() },
  })
    .sort({ dueAt: 1 })
    .limit(30)
    .lean();

  return (
    <div className="mx-auto max-w-2xl">
      <StudySession
        deckId={String(deck._id)}
        deckTitle={deck.title}
        initialQueue={cards.map((c) => ({
          id: String(c._id),
          front: c.front,
          back: c.back,
        }))}
      />
    </div>
  );
}
