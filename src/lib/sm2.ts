/**
 * SuperMemo 2 (SM-2) spaced-repetition algorithm.
 *
 * The user grades each review with a quality value 0..5. We expose a 4-level
 * UI mapping (Again/Hard/Good/Easy) but the core math operates on 0..5 so the
 * algorithm stays close to the canonical reference.
 *
 * Reference: https://www.supermemo.com/en/blog/application-of-a-computer-to-improve-the-results-obtained-in-working-with-the-supermemo-method
 */

export type Grade = "again" | "hard" | "good" | "easy";

export const GRADE_TO_QUALITY: Record<Grade, number> = {
  again: 0,
  hard: 3,
  good: 4,
  easy: 5,
};

export interface SrsState {
  easeFactor: number;
  interval: number; // days until next review
  repetitions: number; // consecutive successful reviews
  dueAt: Date;
}

export interface ReviewInput {
  easeFactor: number;
  interval: number;
  repetitions: number;
  grade: Grade;
  /** Override "now" — useful for testing. */
  now?: Date;
}

const MIN_EF = 1.3;
const DEFAULT_EF = 2.5;

export function initialState(now: Date = new Date()): SrsState {
  return {
    easeFactor: DEFAULT_EF,
    interval: 0,
    repetitions: 0,
    dueAt: now,
  };
}

export function applyReview(input: ReviewInput): SrsState {
  const now = input.now ?? new Date();
  const q = GRADE_TO_QUALITY[input.grade];
  let { easeFactor, interval, repetitions } = input;

  // Update ease factor first (clamped at MIN_EF)
  easeFactor = Math.max(
    MIN_EF,
    easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  );

  if (q < 3) {
    // Incorrect: reset progress, schedule for tomorrow
    repetitions = 0;
    interval = 1;
  } else {
    repetitions += 1;
    if (repetitions === 1) interval = 1;
    else if (repetitions === 2) interval = 6;
    else interval = Math.round(interval * easeFactor);
  }

  const dueAt = new Date(now.getTime() + interval * 24 * 60 * 60 * 1000);

  return { easeFactor, interval, repetitions, dueAt };
}
