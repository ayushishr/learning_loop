"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Textarea, Label } from "@/components/ui/Input";
import { UICard, UICardBody, UICardHeader, UICardTitle } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";

export function AiQuickGenerate({ deckId }: { deckId?: string } = {}) {
  const router = useRouter();
  const toast = useToast();
  const [source, setSource] = React.useState("");
  const [count, setCount] = React.useState(8);
  const [loading, setLoading] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (source.trim().length < 20) {
      toast.push("error", "Paste at least 20 characters of source material");
      return;
    }
    setLoading(true);
    const res = await fetch("/api/ai/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source, count, ...(deckId ? { deckId } : {}) }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);

    if (!res.ok) {
      toast.push("error", data.error || "Generation failed");
      return;
    }
    toast.push(
      "success",
      `Created ${data.count} cards (${
        data.provider === "gemini" ? "Gemini" : "heuristic fallback"
      })`
    );
    setSource("");
    if (deckId) {
      router.refresh();
    } else {
      router.push(`/decks/${data.deckId}`);
    }
  }

  return (
    <UICard>
      <UICardHeader>
        <UICardTitle>
          ✨ {deckId ? "Add AI-generated cards" : "Generate flashcards from notes"}
        </UICardTitle>
      </UICardHeader>
      <UICardBody>
        <form onSubmit={onSubmit} className="flex flex-col gap-3">
          <Label htmlFor="source" className="sr-only">
            Source material
          </Label>
          <Textarea
            id="source"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="Paste your textbook excerpt, lecture notes, article — anything you want to memorize. AI will turn it into atomic flashcards."
            rows={6}
            maxLength={15000}
            disabled={loading}
          />
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Label htmlFor="count" className="text-[var(--color-muted)]">
                Cards:
              </Label>
              <select
                id="count"
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                disabled={loading}
                className="h-9 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2 text-sm"
              >
                {[3, 5, 8, 10, 15, 20].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <span className="text-xs text-[var(--color-muted)]">
              {source.length} / 15000 chars
            </span>
            <div className="flex-1" />
            <Button type="submit" loading={loading}>
              Generate
            </Button>
          </div>
        </form>
      </UICardBody>
    </UICard>
  );
}
