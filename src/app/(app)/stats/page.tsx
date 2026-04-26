import { Types } from "mongoose";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Deck } from "@/models/Deck";
import { Card } from "@/models/Card";
import { ReviewLog } from "@/models/ReviewLog";
import { UICard, UICardBody, UICardHeader, UICardTitle } from "@/components/ui/Card";
import { StatsChart } from "@/components/StatsChart";

export const dynamic = "force-dynamic";

export default async function StatsPage() {
  const session = await auth();
  const userId = new Types.ObjectId(session!.user.id);

  await connectDB();
  const now = new Date();
  const start = new Date(now.getTime() - 13 * 24 * 60 * 60 * 1000);
  start.setHours(0, 0, 0, 0);

  const [deckCount, cardTotals, reviewsByDay, gradeBreakdown, totalReviews] =
    await Promise.all([
      Deck.countDocuments({ userId }),
      Card.aggregate<{ total: number; due: number; mastered: number }>([
        { $match: { userId } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            due: { $sum: { $cond: [{ $lte: ["$dueAt", now] }, 1, 0] } },
            mastered: { $sum: { $cond: [{ $gte: ["$interval", 21] }, 1, 0] } },
          },
        },
      ]),
      ReviewLog.aggregate<{ _id: string; count: number }>([
        { $match: { userId, reviewedAt: { $gte: start } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$reviewedAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      ReviewLog.aggregate<{ _id: string; count: number }>([
        { $match: { userId } },
        { $group: { _id: "$grade", count: { $sum: 1 } } },
      ]),
      ReviewLog.countDocuments({ userId }),
    ]);

  const stats = cardTotals[0] ?? { total: 0, due: 0, mastered: 0 };
  const grades = Object.fromEntries(gradeBreakdown.map((g) => [g._id, g.count]));

  // Build 14-day series
  const map = new Map(reviewsByDay.map((r) => [r._id, r.count]));
  const days: { date: string; count: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    days.push({ date: key, count: map.get(key) ?? 0 });
  }

  const accuracy =
    totalReviews > 0
      ? Math.round(
          (((grades.good ?? 0) + (grades.easy ?? 0)) / totalReviews) * 100
        )
      : 0;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Your stats</h1>
        <p className="mt-1 text-sm text-[var(--color-muted)]">
          Progress, retention, and review activity over the last 14 days.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Stat label="Decks" value={deckCount} />
        <Stat label="Cards" value={stats.total} />
        <Stat label="Mastered" value={stats.mastered} hint="≥ 21d interval" />
        <Stat label="Accuracy" value={`${accuracy}%`} hint="good + easy" />
      </div>

      <UICard>
        <UICardHeader>
          <UICardTitle>Reviews — last 14 days</UICardTitle>
        </UICardHeader>
        <UICardBody>
          {totalReviews === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--color-muted)]">
              No reviews yet. Complete a study session to see your activity here.
            </p>
          ) : (
            <StatsChart data={days} />
          )}
        </UICardBody>
      </UICard>

      <UICard>
        <UICardHeader>
          <UICardTitle>Grade breakdown</UICardTitle>
        </UICardHeader>
        <UICardBody>
          <div className="grid grid-cols-4 gap-3">
            <Tally label="Again" value={grades.again ?? 0} color="text-[var(--color-danger)]" />
            <Tally label="Hard" value={grades.hard ?? 0} />
            <Tally label="Good" value={grades.good ?? 0} color="text-[var(--color-brand)]" />
            <Tally label="Easy" value={grades.easy ?? 0} color="text-[var(--color-success)]" />
          </div>
        </UICardBody>
      </UICard>
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <UICard>
      <UICardBody className="!pt-5">
        <p className="text-xs uppercase tracking-wide text-[var(--color-muted)]">
          {label}
        </p>
        <p className="mt-1 text-2xl font-semibold">{value}</p>
        {hint && <p className="mt-0.5 text-xs text-[var(--color-muted)]">{hint}</p>}
      </UICardBody>
    </UICard>
  );
}

function Tally({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color?: string;
}) {
  return (
    <div className="rounded-lg border border-[var(--color-border)] p-3">
      <p className="text-xs uppercase text-[var(--color-muted)]">{label}</p>
      <p className={`mt-1 text-xl font-semibold ${color || ""}`}>{value}</p>
    </div>
  );
}
