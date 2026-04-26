import { describe, it, expect } from "vitest";
import { applyReview, initialState, GRADE_TO_QUALITY } from "@/lib/sm2";

const FIXED_NOW = new Date("2026-01-01T00:00:00Z");

describe("SM-2 algorithm", () => {
  it("starts a new card with default ease 2.5 and zero interval", () => {
    const s = initialState(FIXED_NOW);
    expect(s.easeFactor).toBe(2.5);
    expect(s.interval).toBe(0);
    expect(s.repetitions).toBe(0);
    expect(s.dueAt.getTime()).toBe(FIXED_NOW.getTime());
  });

  it("schedules a 'good' first review for 1 day later", () => {
    const result = applyReview({
      easeFactor: 2.5,
      interval: 0,
      repetitions: 0,
      grade: "good",
      now: FIXED_NOW,
    });
    expect(result.repetitions).toBe(1);
    expect(result.interval).toBe(1);
    const dayMs = 24 * 60 * 60 * 1000;
    expect(result.dueAt.getTime() - FIXED_NOW.getTime()).toBe(dayMs);
  });

  it("schedules a second 'good' review 6 days later", () => {
    let s = applyReview({
      easeFactor: 2.5,
      interval: 0,
      repetitions: 0,
      grade: "good",
      now: FIXED_NOW,
    });
    s = applyReview({
      easeFactor: s.easeFactor,
      interval: s.interval,
      repetitions: s.repetitions,
      grade: "good",
      now: FIXED_NOW,
    });
    expect(s.repetitions).toBe(2);
    expect(s.interval).toBe(6);
  });

  it("uses ease factor for the third+ reviews (interval = prev * EF)", () => {
    let s = { easeFactor: 2.5, interval: 0, repetitions: 0 };
    s = applyReview({ ...s, grade: "good", now: FIXED_NOW });
    s = applyReview({ ...s, grade: "good", now: FIXED_NOW });
    const third = applyReview({ ...s, grade: "good", now: FIXED_NOW });
    expect(third.repetitions).toBe(3);
    // interval was 6, EF after two 'good' reviews is 2.5 (q=4 keeps EF unchanged)
    expect(third.interval).toBe(Math.round(6 * third.easeFactor));
  });

  it("resets repetitions and shortens interval on 'again'", () => {
    let s = { easeFactor: 2.5, interval: 0, repetitions: 0 };
    s = applyReview({ ...s, grade: "good", now: FIXED_NOW });
    s = applyReview({ ...s, grade: "good", now: FIXED_NOW });
    const fail = applyReview({ ...s, grade: "again", now: FIXED_NOW });
    expect(fail.repetitions).toBe(0);
    expect(fail.interval).toBe(1);
    // EF should drop on a failure
    expect(fail.easeFactor).toBeLessThan(2.5);
  });

  it("never lets ease factor drop below 1.3", () => {
    let s = { easeFactor: 2.5, interval: 0, repetitions: 0 };
    for (let i = 0; i < 20; i++) {
      s = applyReview({ ...s, grade: "again", now: FIXED_NOW });
    }
    expect(s.easeFactor).toBeGreaterThanOrEqual(1.3);
  });

  it("'easy' boosts ease factor more than 'good'", () => {
    const easy = applyReview({
      easeFactor: 2.5,
      interval: 6,
      repetitions: 2,
      grade: "easy",
      now: FIXED_NOW,
    });
    const good = applyReview({
      easeFactor: 2.5,
      interval: 6,
      repetitions: 2,
      grade: "good",
      now: FIXED_NOW,
    });
    expect(easy.easeFactor).toBeGreaterThan(good.easeFactor);
  });

  it("maps each UI grade to the canonical SM-2 quality value", () => {
    expect(GRADE_TO_QUALITY.again).toBe(0);
    expect(GRADE_TO_QUALITY.hard).toBe(3);
    expect(GRADE_TO_QUALITY.good).toBe(4);
    expect(GRADE_TO_QUALITY.easy).toBe(5);
  });
});
