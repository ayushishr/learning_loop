"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { UICard, UICardBody } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";

interface QueueCard {
  id: string;
  front: string;
  back: string;
}

const GRADES = [
  {
    grade: "again" as const,
    label: "Again",
    hint: "<1m",
    variant: "danger" as const,
    keys: ["1"],
  },
  {
    grade: "hard" as const,
    label: "Hard",
    hint: "shorter",
    variant: "outline" as const,
    keys: ["2"],
  },
  {
    grade: "good" as const,
    label: "Good",
    hint: "regular",
    variant: "primary" as const,
    keys: ["3", " "],
  },
  {
    grade: "easy" as const,
    label: "Easy",
    hint: "longer",
    variant: "secondary" as const,
    keys: ["4"],
  },
];

export function StudySession({
  deckId,
  deckTitle,
  initialQueue,
}: {
  deckId: string;
  deckTitle: string;
  initialQueue: QueueCard[];
}) {
  const toast = useToast();
  const [queue] = React.useState(initialQueue);
  const [index, setIndex] = React.useState(0);
  const [revealed, setRevealed] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [counts, setCounts] = React.useState({
    again: 0,
    hard: 0,
    good: 0,
    easy: 0,
  });

  const current = queue[index];
  const done = index >= queue.length;

  const submitGrade = React.useCallback(
    async (grade: "again" | "hard" | "good" | "easy") => {
      if (!current || submitting) return;
      setSubmitting(true);
      const res = await fetch(`/api/cards/${current.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grade }),
      });
      setSubmitting(false);

      if (!res.ok) {
        toast.push("error", "Could not save review");
        return;
      }

      setCounts((c) => ({ ...c, [grade]: c[grade] + 1 }));
      setRevealed(false);
      setIndex((i) => i + 1);
    },
    [current, submitting, toast]
  );

  // Keyboard shortcuts
  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (done) return;
      if (!revealed) {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          setRevealed(true);
        }
        return;
      }
      for (const g of GRADES) {
        if (g.keys.includes(e.key)) {
          e.preventDefault();
          submitGrade(g.grade);
          return;
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, revealed, submitGrade]);

  if (queue.length === 0) {
    return (
      <UICard>
        <UICardBody className="text-center !py-16">
          <h2 className="text-xl font-semibold">All caught up</h2>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            No cards are due in this deck right now. Come back later.
          </p>
          <Link href={`/decks/${deckId}`} className="mt-6 inline-block">
            <Button>Back to deck</Button>
          </Link>
        </UICardBody>
      </UICard>
    );
  }

  if (done) {
    const total = counts.again + counts.hard + counts.good + counts.easy;
    return (
      <UICard>
        <UICardBody className="text-center !py-12">
          <h2 className="text-2xl font-semibold">Session complete 🎉</h2>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            You reviewed {total} card{total === 1 ? "" : "s"}.
          </p>
          <div className="mx-auto mt-6 grid max-w-sm grid-cols-4 gap-3 text-sm">
            <Tally label="Again" value={counts.again} color="text-[var(--color-danger)]" />
            <Tally label="Hard" value={counts.hard} />
            <Tally label="Good" value={counts.good} color="text-[var(--color-brand)]" />
            <Tally label="Easy" value={counts.easy} color="text-[var(--color-success)]" />
          </div>
          <div className="mt-8 flex justify-center gap-2">
            <Link href={`/decks/${deckId}`}>
              <Button variant="outline">Back to deck</Button>
            </Link>
            <Link href="/dashboard">
              <Button>Dashboard</Button>
            </Link>
          </div>
        </UICardBody>
      </UICard>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between text-sm text-[var(--color-muted)]">
        <span>{deckTitle}</span>
        <span>
          {index + 1} of {queue.length}
        </span>
      </div>
      <Progress value={(index / queue.length) * 100} />

      <UICard>
        <UICardBody className="!py-12">
          <p className="text-center text-xs uppercase tracking-wide text-[var(--color-muted)]">
            Front
          </p>
          <p className="mt-3 whitespace-pre-wrap text-center text-xl font-medium">
            {current.front}
          </p>
          {revealed && (
            <>
              <hr className="my-8 border-[var(--color-border)]" />
              <p className="text-center text-xs uppercase tracking-wide text-[var(--color-muted)]">
                Back
              </p>
              <p className="mt-3 whitespace-pre-wrap text-center text-lg">
                {current.back}
              </p>
            </>
          )}
        </UICardBody>
      </UICard>

      {!revealed ? (
        <Button size="lg" onClick={() => setRevealed(true)}>
          Show answer <span className="ml-2 text-xs opacity-70">[Space]</span>
        </Button>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {GRADES.map((g) => (
            <Button
              key={g.grade}
              variant={g.variant}
              size="lg"
              disabled={submitting}
              onClick={() => submitGrade(g.grade)}
              className="flex-col !py-3"
            >
              <span>{g.label}</span>
              <span className="text-xs opacity-70">[{g.keys[0]}]</span>
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}

function Progress({ value }: { value: number }) {
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-border)]"
    >
      <div
        className="h-full bg-[var(--color-brand)] transition-all"
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

function Tally({ label, value, color }: { label: string; value: number; color?: string }) {
  return (
    <div className="rounded-lg border border-[var(--color-border)] p-3">
      <p className="text-xs uppercase text-[var(--color-muted)]">{label}</p>
      <p className={`mt-1 text-xl font-semibold ${color || ""}`}>{value}</p>
    </div>
  );
}
