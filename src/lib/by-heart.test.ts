import { describe, expect, it } from "vitest";
import { shadeOf, standing, type Reviews } from "./by-heart";
import type { Sm2State } from "./types";

const NOW = new Date(2026, 11, 20, 12);
const review = (over: Partial<Sm2State>): Sm2State => ({
  repetitions: 3,
  easeFactor: 2.5,
  intervalDays: 10,
  nextDueDate: "2026-12-25",
  lastReviewedDate: "2026-12-15",
  timesSeen: 4,
  timesCorrect: 4,
  lapses: 0,
  ...over,
});
const known = new Set(["1:1", "1:2", "1:3"]);
const reviews: Reviews = {
  "1:1": review({ nextDueDate: "2026-12-30", lastReviewedDate: "2026-12-20" }),
  "1:2": review({ nextDueDate: "2026-12-19", lastReviewedDate: "2026-12-09", timesCorrect: 1, lapses: 2 }),
  // Not known, whatever it once was.
  "1:4": review({ lapses: 9 }),
};

describe("standing", () => {
  it("counts only the verses that are known", () => {
    // 1:3 was never gone over, so it's due.
    expect(standing(["1:1", "1:2", "1:3", "1:4"], known, reviews, NOW)).toMatchObject({ verses: 4, known: 3, due: 2, last: "2026-12-20" });
  });

  it("counts a verse's slips once it has any, and none for one that isn't known", () => {
    expect(standing(["1:1"], known, reviews, NOW).slips).toBe(0);
    expect(standing(["1:2"], known, reviews, NOW).slips).toBeGreaterThan(0);
    expect(standing(["1:4"], known, reviews, NOW)).toMatchObject({ known: 0, due: 0, slips: 0, last: null });
  });
});

describe("shadeOf", () => {
  const shade = (view: "known" | "when" | "slips", key: string) => shadeOf(view, key, known, reviews, NOW);

  it("leaves a verse that isn't known pale in every view", () => {
    for (const view of ["known", "when", "slips"] as const) expect(shade(view, "1:4")).toBe(0);
  });

  it("is darkest on the day a verse was gone over, and palest once it's due", () => {
    expect(shade("when", "1:1")).toBe(3);
    expect(shade("when", "1:2")).toBe(1);
  });

  it("gets darker with the slips", () => {
    expect(shade("slips", "1:1")).toBe(1);
    expect(shade("slips", "1:2")).toBe(3);
  });
});
