import Link from "next/link";

const NAME = "Ayushi Shrivastava";
const GITHUB_URL = process.env.NEXT_PUBLIC_GITHUB_URL || "https://github.com/ayushishrivastava";
const LINKEDIN_URL =
  process.env.NEXT_PUBLIC_LINKEDIN_URL || "https://www.linkedin.com/in/ayushishrivastava";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-[var(--color-muted)] sm:flex-row">
        <p>
          Built by <span className="font-medium text-[var(--color-foreground)]">{NAME}</span>{" "}
          &middot; LearnLoop
        </p>
        <nav className="flex items-center gap-4" aria-label="Author links">
          <Link
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--color-brand)] underline-offset-4 hover:underline"
          >
            GitHub
          </Link>
          <Link
            href={LINKEDIN_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--color-brand)] underline-offset-4 hover:underline"
          >
            LinkedIn
          </Link>
        </nav>
      </div>
    </footer>
  );
}
