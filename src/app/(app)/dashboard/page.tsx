import Link from "next/link";
import { Types } from "mongoose";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Deck } from "@/models/Deck";
import { Card } from "@/models/Card";
import { ReviewLog } from "@/models/ReviewLog";
import { Button } from "@/components/ui/Button";
import { UICard, UICardBody, UICardHeader, UICardTitle } from "@/components/ui/Card";
import { AiQuickGenerate } from "@/components/AiQuickGenerate";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await auth();
  const userId = new Types.ObjectId(session!.user.id);

  await connectDB();
  const [decks, cardStats, recentReviews] = await Promise.all([
    Deck.find({ userId }).sort({ updatedAt: -1 }).limit(4).lean(),
    Card.aggregate<{ total: number; due: number; mastered: number }>([
      { $match: { userId } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          due: { $sum: { $cond: [{ $lte: ["$dueAt", new Date()] }, 1, 0] } },
          mastered: { $sum: { $cond: [{ $gte: ["$interval", 21] }, 1, 0] } },
        },
      },
    ]),
    ReviewLog.countDocuments({
      userId,
      reviewedAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    }),
  ]);

  const stats = cardStats[0] ?? { total: 0, due: 0, mastered: 0 };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Hello, {session!.user.name?.split(" ")[0] ?? "learner"} 👋
        </h1>
        <p className="mt-1 text-[var(--color-muted)]">
          {stats.due > 0
            ? `You have ${stats.due} card${stats.due === 1 ? "" : "s"} due for review.`
            : "You're all caught up. Great work."}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Stat label="Decks" value={decks.length === 4 ? "4+" : String(decks.length)} />
        <Stat label="Cards" value={String(stats.total)} />
        <Stat label="Due now" value={String(stats.due)} highlight={stats.due > 0} />
        <Stat label="Reviewed (24h)" value={String(recentReviews)} />
      </div>

      <AiQuickGenerate />

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Recent decks</h2>
          <Link href="/decks">
            <Button variant="ghost" size="sm">
              View all
            </Button>
          </Link>
        </div>
        {decks.length === 0 ? (
          <UICard>
            <UICardBody className="text-center">
              <p className="text-sm text-[var(--color-muted)]">
                No decks yet. Paste some study material above, or
              </p>
              <Link href="/decks/new" className="mt-3 inline-block">
                <Button size="sm">Create a deck manually</Button>
              </Link>
            </UICardBody>
          </UICard>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {decks.map((d) => (
              <Link key={String(d._id)} href={`/decks/${d._id}`} className="block">
                <UICard className="h-full transition hover:border-[var(--color-brand)]">
                  <UICardHeader>
                    <UICardTitle>{d.title}</UICardTitle>
                  </UICardHeader>
                  <UICardBody>
                    <p className="line-clamp-2 text-sm text-[var(--color-muted)]">
                      {d.description || "No description"}
                    </p>
                  </UICardBody>
                </UICard>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <UICard>
      <UICardBody className="!pt-5">
        <p className="text-xs uppercase tracking-wide text-[var(--color-muted)]">
          {label}
        </p>
        <p
          className={`mt-1 text-2xl font-semibold ${
            highlight ? "text-[var(--color-brand)]" : ""
          }`}
        >
          {value}
        </p>
      </UICardBody>
    </UICard>
  );
}
