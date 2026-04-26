"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Label } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";

export interface DeckSummary {
  id: string;
  title: string;
  description: string;
  tags: string[];
}

export function DeckHeader({
  deck,
  dueCount,
  totalCount,
}: {
  deck: DeckSummary;
  dueCount: number;
  totalCount: number;
}) {
  const router = useRouter();
  const toast = useToast();
  const [editing, setEditing] = React.useState(false);
  const [title, setTitle] = React.useState(deck.title);
  const [description, setDescription] = React.useState(deck.description);
  const [busy, setBusy] = React.useState(false);

  async function save() {
    setBusy(true);
    const res = await fetch(`/api/decks/${deck.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: title.trim(), description: description.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      toast.push("error", data.error || "Could not save");
      return;
    }
    toast.push("success", "Deck updated");
    setEditing(false);
    router.refresh();
  }

  async function deleteDeck() {
    if (!confirm("Delete this deck and all its cards? This cannot be undone.")) return;
    const res = await fetch(`/api/decks/${deck.id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      toast.push("error", data.error || "Could not delete deck");
      return;
    }
    toast.push("success", "Deck deleted");
    router.push("/decks");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <Link href="/decks" className="text-sm text-[var(--color-muted)] hover:underline">
        ← All decks
      </Link>

      {editing ? (
        <div className="flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="d-title">Title</Label>
            <Input
              id="d-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="d-desc">Description</Label>
            <Textarea
              id="d-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
            />
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={save} loading={busy}>
              Save
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{deck.title}</h1>
            {deck.description && (
              <p className="mt-1 text-[var(--color-muted)]">{deck.description}</p>
            )}
            <p className="mt-2 text-xs text-[var(--color-muted)]">
              {totalCount} card{totalCount === 1 ? "" : "s"} · {dueCount} due
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {dueCount > 0 ? (
              <Link href={`/decks/${deck.id}/study`}>
                <Button>Study {dueCount} due</Button>
              </Link>
            ) : (
              <Button disabled>No cards due</Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
              Edit
            </Button>
            <Button variant="ghost" size="sm" onClick={deleteDeck}>
              Delete
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
