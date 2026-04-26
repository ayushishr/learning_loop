"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Label } from "@/components/ui/Input";
import { UICard, UICardBody } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import { formatRelativeTime } from "@/lib/utils";

export interface CardItem {
  id: string;
  front: string;
  back: string;
  interval: number;
  repetitions: number;
  dueAt: string;
  lastReviewedAt: string | null;
  source: "manual" | "ai";
  isDue: boolean;
}

export function DeckCardList({
  deckId,
  initialCards,
}: {
  deckId: string;
  initialCards: CardItem[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [cards, setCards] = React.useState(initialCards);
  const [editingId, setEditingId] = React.useState<string | null>(null);

  async function addCard(front: string, back: string) {
    const res = await fetch(`/api/decks/${deckId}/cards`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ front, back }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.push("error", data.error || "Could not add card");
      return false;
    }
    setCards((cs) => [
      ...cs,
      {
        id: data.id,
        front: data.front,
        back: data.back,
        interval: 0,
        repetitions: 0,
        dueAt: new Date().toISOString(),
        lastReviewedAt: null,
        source: "manual",
        isDue: true,
      },
    ]);
    toast.push("success", "Card added");
    router.refresh();
    return true;
  }

  async function updateCard(id: string, front: string, back: string) {
    const res = await fetch(`/api/cards/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ front, back }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.push("error", data.error || "Could not update card");
      return false;
    }
    setCards((cs) => cs.map((c) => (c.id === id ? { ...c, front, back } : c)));
    setEditingId(null);
    toast.push("success", "Card updated");
    return true;
  }

  async function deleteCard(id: string) {
    if (!confirm("Delete this card? This cannot be undone.")) return;
    const res = await fetch(`/api/cards/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      toast.push("error", data.error || "Could not delete card");
      return;
    }
    setCards((cs) => cs.filter((c) => c.id !== id));
    toast.push("success", "Card deleted");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <AddCardForm onSubmit={addCard} />

      {cards.length === 0 ? (
        <UICard>
          <UICardBody className="text-center text-sm text-[var(--color-muted)]">
            No cards yet. Add your first one above, or use AI to generate a batch.
          </UICardBody>
        </UICard>
      ) : (
        <ul className="flex flex-col gap-3">
          {cards.map((c) => (
            <li key={c.id}>
              {editingId === c.id ? (
                <EditCardForm
                  card={c}
                  onSave={(front, back) => updateCard(c.id, front, back)}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <CardRow
                  card={c}
                  onEdit={() => setEditingId(c.id)}
                  onDelete={() => deleteCard(c.id)}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CardRow({
  card,
  onEdit,
  onDelete,
}: {
  card: CardItem;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <UICard className="p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <p className="font-medium">{card.front}</p>
          <p className="mt-1 whitespace-pre-wrap text-sm text-[var(--color-muted)]">
            {card.back}
          </p>
          <div className="mt-2 flex flex-wrap gap-2 text-xs text-[var(--color-muted)]">
            {card.source === "ai" && (
              <span className="rounded bg-[var(--color-brand-soft)] px-1.5 py-0.5 text-[var(--color-brand)]">
                AI
              </span>
            )}
            <span>
              {card.repetitions === 0
                ? "New"
                : `Reviewed ${card.repetitions}× · ${card.interval}d interval`}
            </span>
            <span>·</span>
            <span>
              {card.isDue
                ? "Due now"
                : `Next: ${formatRelativeTime(card.dueAt)}`}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 gap-1">
          <Button variant="ghost" size="sm" onClick={onEdit}>
            Edit
          </Button>
          <Button variant="ghost" size="sm" onClick={onDelete}>
            Delete
          </Button>
        </div>
      </div>
    </UICard>
  );
}

function AddCardForm({
  onSubmit,
}: {
  onSubmit: (front: string, back: string) => Promise<boolean>;
}) {
  const [front, setFront] = React.useState("");
  const [back, setBack] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  async function handle(e: React.FormEvent) {
    e.preventDefault();
    if (!front.trim() || !back.trim()) return;
    setBusy(true);
    const ok = await onSubmit(front.trim(), back.trim());
    setBusy(false);
    if (ok) {
      setFront("");
      setBack("");
    }
  }

  return (
    <UICard>
      <UICardBody>
        <form onSubmit={handle} className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="card-front">Front</Label>
              <Input
                id="card-front"
                value={front}
                onChange={(e) => setFront(e.target.value)}
                placeholder="Question or prompt"
                maxLength={2000}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="card-back">Back</Label>
              <Input
                id="card-back"
                value={back}
                onChange={(e) => setBack(e.target.value)}
                placeholder="Answer"
                maxLength={2000}
                required
              />
            </div>
          </div>
          <div>
            <Button type="submit" size="sm" loading={busy}>
              Add card
            </Button>
          </div>
        </form>
      </UICardBody>
    </UICard>
  );
}

function EditCardForm({
  card,
  onSave,
  onCancel,
}: {
  card: CardItem;
  onSave: (front: string, back: string) => Promise<boolean>;
  onCancel: () => void;
}) {
  const [front, setFront] = React.useState(card.front);
  const [back, setBack] = React.useState(card.back);
  const [busy, setBusy] = React.useState(false);

  async function handle(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    await onSave(front.trim(), back.trim());
    setBusy(false);
  }

  return (
    <UICard>
      <UICardBody>
        <form onSubmit={handle} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Front</Label>
            <Textarea
              value={front}
              onChange={(e) => setFront(e.target.value)}
              maxLength={2000}
              rows={2}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Back</Label>
            <Textarea
              value={back}
              onChange={(e) => setBack(e.target.value)}
              maxLength={2000}
              rows={2}
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="sm" loading={busy}>
              Save
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </form>
      </UICardBody>
    </UICard>
  );
}
