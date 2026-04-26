import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-12">
      <Link href="/" className="mb-8 flex items-center gap-2 font-semibold">
        <span
          aria-hidden="true"
          className="grid h-8 w-8 place-items-center rounded-lg bg-[var(--color-brand)] text-[var(--color-brand-fg)]"
        >
          ↻
        </span>
        LearnLoop
      </Link>
      <div className="w-full max-w-sm rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-sm">
        {children}
      </div>
    </main>
  );
}
