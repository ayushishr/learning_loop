import { Types } from "mongoose";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Deck } from "@/models/Deck";
import { Card } from "@/models/Card";
import { DeckHeader } from "@/components/DeckHeader";
import { DeckCardList, type CardItem } from "@/components/DeckCardList";
import { AiQuickGenerate } from "@/components/AiQuickGenerate";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function DeckDetailPage({ params }: Props) {
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) notFound();

  const session = await auth();
  await connectDB();
  const deck = await Deck.findOne({ _id: id, userId: session!.user.id }).lean();
  if (!deck) notFound();

  const cards = await Card.find({ deckId: id, userId: session!.user.id })
    .sort({ createdAt: 1 })
    .lean();

  const now = Date.now();
  const cardItems: CardItem[] = cards.map((c) => ({
    id: String(c._id),
    front: c.front,
    back: c.back,
    interval: c.interval,
    repetitions: c.repetitions,
    dueAt: new Date(c.dueAt).toISOString(),
    lastReviewedAt: c.lastReviewedAt ? new Date(c.lastReviewedAt).toISOString() : null,
    source: c.source,
    isDue: new Date(c.dueAt).getTime() <= now,
  }));
  const dueCount = cardItems.filter((c) => c.isDue).length;

  return (
    <div className="flex flex-col gap-8">
      <DeckHeader
        deck={{
          id: String(deck._id),
          title: deck.title,
          description: deck.description,
          tags: deck.tags,
        }}
        totalCount={cardItems.length}
        dueCount={dueCount}
      />

      <AiQuickGenerate deckId={String(deck._id)} />

      <section>
        <h2 className="mb-3 text-lg font-semibold">Cards</h2>
        <DeckCardList deckId={String(deck._id)} initialCards={cardItems} />
      </section>
    </div>
  );
}
