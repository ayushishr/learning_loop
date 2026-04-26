import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { Deck } from "@/models/Deck";
import { Card } from "@/models/Card";
import { ReviewLog } from "@/models/ReviewLog";
import { requireUserId } from "@/lib/api";

export async function GET() {
  const auth = await requireUserId();
  if (!auth.ok) return auth.response;

  await connectDB();
  const userId = new Types.ObjectId(auth.userId);
  const now = new Date();
  const start = new Date(now.getTime() - 13 * 24 * 60 * 60 * 1000);
  start.setHours(0, 0, 0, 0);

  const [deckCount, cardTotals, reviewsByDay, gradeBreakdown] = await Promise.all([
    Deck.countDocuments({ userId }),
    Card.aggregate<{ total: number; due: number; mastered: number }>([
      { $match: { userId } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          due: { $sum: { $cond: [{ $lte: ["$dueAt", now] }, 1, 0] } },
          // "Mastered" = interval >= 21 days (SM-2 long-term retention threshold)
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
  ]);

  // Fill in missing days for the last 14 days
  const reviewsByDayMap = new Map(reviewsByDay.map((r) => [r._id, r.count]));
  const days: { date: string; count: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    days.push({ date: key, count: reviewsByDayMap.get(key) ?? 0 });
  }

  const totals = cardTotals[0] ?? { total: 0, due: 0, mastered: 0 };

  return NextResponse.json({
    decks: deckCount,
    cards: { total: totals.total, due: totals.due, mastered: totals.mastered },
    reviewsByDay: days,
    gradeBreakdown: Object.fromEntries(gradeBreakdown.map((g) => [g._id, g.count])),
    totalReviews: gradeBreakdown.reduce((sum, g) => sum + g.count, 0),
  });
}
