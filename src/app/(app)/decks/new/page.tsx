"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Label } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";

export default function NewDeckPage() {
  const router = useRouter();
  const toast = useToast();
  const [loading, setLoading] = React.useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const tags = String(fd.get("tags") || "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const res = await fetch("/api/decks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: String(fd.get("title") || ""),
        description: String(fd.get("description") || ""),
        tags,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);

    if (!res.ok) {
      toast.push("error", data.error || "Could not create deck");
      return;
    }
    toast.push("success", "Deck created");
    router.push(`/decks/${data.id}`);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-6">
        <Link href="/decks" className="text-sm text-[var(--color-muted)] hover:underline">
          ← Back to decks
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight">Create a new deck</h1>
      </div>

      <form
        onSubmit={onSubmit}
        className="flex flex-col gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
      >
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="title">Title</Label>
          <Input id="title" name="title" required maxLength={120} placeholder="e.g. Spanish vocabulary" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="description">Description (optional)</Label>
          <Textarea
            id="description"
            name="description"
            maxLength={500}
            placeholder="What is this deck about?"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="tags">Tags (optional, comma-separated)</Label>
          <Input id="tags" name="tags" placeholder="language, beginner" />
        </div>
        <div className="mt-2 flex items-center gap-2">
          <Button type="submit" loading={loading}>
            Create deck
          </Button>
          <Link href="/decks">
            <Button type="button" variant="ghost">
              Cancel
            </Button>
          </Link>
        </div>
      </form>
    </div>
  );
}
