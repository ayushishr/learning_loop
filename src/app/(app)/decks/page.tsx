import Link from "next/link";
import { Types } from "mongoose";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Deck } from "@/models/Deck";
import { Card } from "@/models/Card";
import { Button } from "@/components/ui/Button";
import { UICard, UICardBody, UICardHeader, UICardTitle } from "@/components/ui/Card";
import { formatRelativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DecksPage() {
  const session = await auth();
  const userId = new Types.ObjectId(session!.user.id);

  await connectDB();
  const decks = await Deck.find({ userId }).sort({ updatedAt: -1 }).lean();

  const counts = await Card.aggregate<{
    _id: { deckId: string };
    total: number;
    due: number;
  }>([
    { $match: { userId } },
    {
      $group: {
        _id: { deckId: "$deckId" },
        total: { $sum: 1 },
        due: { $sum: { $cond: [{ $lte: ["$dueAt", new Date()] }, 1, 0] } },
      },
    },
  ]);
  const byId = new Map(
    counts.map((c) => [String(c._id.deckId), { total: c.total, due: c.due }])
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Your decks</h1>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            {decks.length} deck{decks.length === 1 ? "" : "s"}
          </p>
        </div>
        <Link href="/decks/new">
          <Button>+ New deck</Button>
        </Link>
      </div>

      {decks.length === 0 ? (
        <UICard>
          <UICardBody className="text-center !py-12">
            <p className="text-sm text-[var(--color-muted)]">
              No decks yet. Create one to get started.
            </p>
            <Link href="/decks/new" className="mt-4 inline-block">
              <Button>Create your first deck</Button>
            </Link>
          </UICardBody>
        </UICard>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {decks.map((d) => {
            const c = byId.get(String(d._id)) ?? { total: 0, due: 0 };
            return (
              <Link key={String(d._id)} href={`/decks/${d._id}`} className="block">
                <UICard className="h-full transition hover:border-[var(--color-brand)]">
                  <UICardHeader className="flex items-start justify-between gap-2">
                    <UICardTitle className="line-clamp-2">{d.title}</UICardTitle>
                    {c.due > 0 && (
                      <span className="shrink-0 rounded-full bg-[var(--color-brand-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--color-brand)]">
                        {c.due} due
                      </span>
                    )}
                  </UICardHeader>
                  <UICardBody>
                    <p className="line-clamp-2 min-h-[2.5rem] text-sm text-[var(--color-muted)]">
                      {d.description || "No description"}
                    </p>
                    <div className="mt-3 flex items-center justify-between text-xs text-[var(--color-muted)]">
                      <span>{c.total} card{c.total === 1 ? "" : "s"}</span>
                      <span>{formatRelativeTime(d.updatedAt)}</span>
                    </div>
                  </UICardBody>
                </UICard>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
