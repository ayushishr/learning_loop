import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { auth } from "@/lib/auth";

export default async function LandingPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <main className="flex-1">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span
            aria-hidden="true"
            className="grid h-8 w-8 place-items-center rounded-lg bg-[var(--color-brand)] text-[var(--color-brand-fg)]"
          >
            ↻
          </span>
          LearnLoop
        </Link>
        <nav className="flex items-center gap-2">
          <Link href="/login">
            <Button variant="ghost" size="sm">
              Sign in
            </Button>
          </Link>
          <Link href="/signup">
            <Button size="sm">Get started</Button>
          </Link>
        </nav>
      </header>

      <section className="mx-auto max-w-3xl px-4 py-16 text-center sm:py-24">
        <span className="inline-block rounded-full bg-[var(--color-brand-soft)] px-3 py-1 text-xs font-semibold tracking-wide text-[var(--color-brand)] uppercase">
          Spaced repetition · AI · Open
        </span>
        <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-6xl">
          Learn anything.<br />
          <span className="text-[var(--color-brand)]">Remember it forever.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-lg text-[var(--color-muted)]">
          Paste your notes. AI builds the flashcards. A scientifically-tuned spaced
          repetition algorithm tells you exactly what to review and when. No more cramming.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link href="/signup">
            <Button size="lg">Start learning free</Button>
          </Link>
          <Link href="/login">
            <Button size="lg" variant="outline">
              I have an account
            </Button>
          </Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-6 px-4 pb-16 sm:grid-cols-3">
        <Feature
          title="AI-generated cards"
          body="Paste study material and get atomic, tutor-quality flashcards in seconds — Gemini under the hood."
        />
        <Feature
          title="SM-2 scheduling"
          body="Your reviews adapt to how well you actually know each card. Forget less, study less."
        />
        <Feature
          title="Track your progress"
          body="Review streaks, mastery counts, and a 14-day activity chart so you see growth, not guesswork."
        />
      </section>
    </main>
  );
}

function Feature({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
      <h3 className="font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-[var(--color-muted)]">{body}</p>
    </div>
  );
}
