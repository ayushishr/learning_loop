# LearnLoop

> **AI-powered spaced-repetition learning companion.**
> Paste any study material → AI builds atomic flashcards → an SM-2 scheduler decides exactly what to review and when. No more cramming.

Built as a House of Edtech full-stack assignment (Jan 2026) by **Ayushi Shrivastava**.

---

## Why this is not a basic CRUD app

The CRUD plumbing (decks, cards, users) is the *foundation*, not the product. The interesting parts are:

1. **SM-2 spaced-repetition algorithm** — every review updates the card's ease factor, repetition count, and next-due timestamp using the canonical SuperMemo 2 formula. Cards you find easy stretch out exponentially; cards you fail snap back to a 1-day interval. The algorithm lives in [`src/lib/sm2.ts`](src/lib/sm2.ts) and is covered by 8 unit tests.
2. **AI flashcard generation** — paste raw notes, Gemini turns them into atomic, tutor-quality cards (one fact per card, question/answer format). When no API key is configured the app gracefully falls back to a heuristic cloze-deletion generator so the feature *always* works.
3. **Adaptive review queue** — the study session pulls only due cards, ordered by `dueAt`, so users never waste time reviewing things they already know.
4. **Real progress analytics** — 14-day review activity chart, mastery count (cards with interval ≥ 21 days = long-term retention threshold), and a grade breakdown.

---

## Tech stack

| Layer        | Choice                                         |
| ------------ | ---------------------------------------------- |
| Framework    | **Next.js 16** (App Router, Turbopack)         |
| Language     | TypeScript (strict)                            |
| Database     | **MongoDB** + Mongoose                         |
| Auth         | NextAuth.js v5 (Credentials, JWT sessions)    |
| Validation   | Zod (every API route)                          |
| Styling      | Tailwind CSS v4 + custom design tokens         |
| AI           | Google Gemini (`gemini-1.5-flash`) + fallback  |
| Charts       | Recharts                                       |
| Testing      | Vitest (unit) + Playwright (e2e smoke)         |
| Deployment   | Vercel (CI/CD via GitHub integration)          |

---

## Quick start

### 1. Prerequisites
- Node.js ≥ 20
- A MongoDB connection string (free MongoDB Atlas works fine)
- Optional: a Gemini API key (free at <https://aistudio.google.com/app/apikey>)

### 2. Install
```bash
npm install
```

### 3. Configure environment
```bash
cp .env.example .env.local
```

Then fill in `.env.local`:

```bash
MONGODB_URI=mongodb+srv://USER:PASS@cluster.mongodb.net/learnloop
AUTH_SECRET=<openssl rand -base64 32>
NEXTAUTH_URL=http://localhost:3000
GEMINI_API_KEY=...   # optional — heuristic fallback used otherwise
```

### 4. Run
```bash
npm run dev
```
Open <http://localhost:3000>.

### 5. Other useful scripts
```bash
npm run typecheck   # TypeScript strict check
npm run test        # SM-2 unit tests (Vitest)
npm run test:e2e    # Playwright smoke (needs the dev server)
npm run build       # production build
```

---

## Project structure

```
src/
├── app/
│   ├── (auth)/                  # Login & signup (route group, no nav)
│   ├── (app)/                   # Protected app shell (dashboard, decks, stats)
│   ├── api/
│   │   ├── auth/[...nextauth]/  # Auth.js handlers
│   │   ├── auth/signup/         # POST — create account
│   │   ├── decks/               # GET list, POST create
│   │   ├── decks/[id]/          # GET / PATCH / DELETE  (cascade cards)
│   │   ├── decks/[id]/cards/    # POST add card
│   │   ├── decks/[id]/queue/    # GET due cards for study session
│   │   ├── cards/[id]/          # PATCH / DELETE
│   │   ├── cards/[id]/review/   # POST — apply SM-2 grading
│   │   ├── ai/generate/         # POST — Gemini → flashcards
│   │   └── stats/               # GET — 14-day activity + mastery
│   ├── layout.tsx               # Session + Toast providers, Footer
│   └── page.tsx                 # Landing page
├── components/                  # UI primitives + feature components
├── lib/
│   ├── auth.ts                  # NextAuth config
│   ├── db.ts                    # Cached Mongoose connection
│   ├── sm2.ts                   # ⭐ SuperMemo 2 algorithm
│   ├── ai.ts                    # Gemini + heuristic fallback
│   ├── validators.ts            # Zod schemas (single source of truth)
│   └── api.ts                   # Auth + error helpers for routes
├── models/                      # Mongoose schemas
└── proxy.ts                     # Edge auth gate (Next.js 16 proxy)
tests/
├── unit/sm2.test.ts             # 8 algorithm tests
└── e2e/smoke.spec.ts            # Landing + auth-gate smoke
```

---

## Security & real-world considerations

| Concern              | Mitigation                                                                                                        |
| -------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **Auth**             | bcrypt (cost 12) for passwords; JWT sessions signed with `AUTH_SECRET`; Credentials provider only.                |
| **Authorization**    | Every read/write filters on `userId` from the JWT. Users *cannot* read or mutate another user's decks/cards.      |
| **Input validation** | All API routes validate with Zod. Length caps prevent payload abuse; ObjectId validity is checked before queries. |
| **Injection**        | Mongoose schema-level types + parameterized queries. No string concatenation into queries.                        |
| **Edge gating**      | `proxy.ts` redirects unauthenticated users away from `/dashboard`, `/decks`, `/stats` at the edge.                 |
| **AI failure**       | Gemini errors are caught and logged; a heuristic fallback keeps the feature functional.                           |
| **Connection reuse** | Mongoose connection cached on `globalThis` so HMR / serverless cold starts don't open a new pool per request.     |
| **Secret hygiene**   | `.env*` is gitignored (except `.env.example`).                                                                    |

### Known production hardening still to do
- **Rate limiting** on `/api/auth/signup`, `/api/auth/[...nextauth]`, and `/api/ai/generate` (e.g. Upstash Ratelimit).
- **CSRF**: Auth.js handles its own CSRF for credential POSTs; custom POST routes use same-origin checks via cookies. For broader protection, add an explicit token check on state-changing routes.
- **Email verification** on signup (currently any email is accepted).
- **AI cost guard**: hard cap per user per day.

---

## Deployment (Vercel)

1. Push this repo to GitHub.
2. Import the repo on <https://vercel.com/new>. Vercel auto-detects Next.js.
3. Add environment variables in **Project → Settings → Environment Variables**:
   - `MONGODB_URI`
   - `AUTH_SECRET`
   - `GEMINI_API_KEY` (optional)
   - `NEXT_PUBLIC_GITHUB_URL` / `NEXT_PUBLIC_LINKEDIN_URL` (optional, override footer)
   - `NEXTAUTH_URL` is set automatically on Vercel from the deployment URL.
4. Deploy. CI/CD is automatic on every push to `main`; preview deploys on every PR.

### MongoDB Atlas: allow Vercel IPs
In Atlas → Network Access, add `0.0.0.0/0` (or use Atlas → Vercel integration for tighter scoping).

---

## Testing

```bash
# Unit tests — pure SM-2 math, no DB needed
npm test

# E2E smoke — landing page renders + protected routes redirect
npm run dev          # in one terminal
npm run test:e2e     # in another
```

Full integration tests against a live Mongo would be next; the unit + smoke combo gives high confidence in the algorithm and the auth gate without requiring a test database in CI.

---

## Roadmap (if I keep building this)

- [ ] OAuth providers (Google, GitHub) via Auth.js
- [ ] PDF / image OCR ingest for source material
- [ ] Audio flashcards for language learning
- [ ] Shareable public decks
- [ ] Mobile PWA install
- [ ] FSRS algorithm as an opt-in alternative to SM-2

---

## Author

**Ayushi Shrivastava** —
[GitHub](https://github.com/ayushishrivastava) · [LinkedIn](https://www.linkedin.com/in/ayushishrivastava)

Submitted for the **House of Edtech** Full-Stack Developer assignment, January 2026.
