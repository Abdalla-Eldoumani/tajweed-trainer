import { describe, it, expect } from "vitest";
import { getCompletedJuz, isKhatmahComplete } from "@/lib/certificate";
import { versesForJuz } from "@/lib/navigation";
import type { KhatmahPlan } from "@/lib/types";

const plan = (over: Partial<KhatmahPlan> = {}): KhatmahPlan => ({
  startDate: "2026-06-01",
  targetDate: "2026-06-30",
  startPage: 1,
  ...over,
});

describe("getCompletedJuz - a juz counts only when fully memorized", () => {
  it("an empty memorized set completes nothing", () => {
    expect(getCompletedJuz(new Set())).toEqual([]);
  });

  it("all of juz 30 memorized returns [30] and nothing else", () => {
    const done = getCompletedJuz(new Set(versesForJuz(30)));
    expect(done).toEqual([30]);
  });

  it("juz 30 minus one verse is NOT complete", () => {
    const minusOne = new Set(versesForJuz(30).slice(1)); // drop the first verse
    expect(getCompletedJuz(minusOne)).not.toContain(30);
  });

  it("a union of full juz 1 and juz 30 returns both", () => {
    const union = new Set([...versesForJuz(1), ...versesForJuz(30)]);
    const done = getCompletedJuz(union);
    expect(done).toContain(1);
    expect(done).toContain(30);
  });
});

describe("isKhatmahComplete - passes through the pace model's finish flag", () => {
  it("is true once the reader reaches the final mushaf page (604)", () => {
    expect(isKhatmahComplete(plan(), 604, "2026-06-29")).toBe(true);
  });

  it("is false partway through (page 300)", () => {
    expect(isKhatmahComplete(plan(), 300, "2026-06-15")).toBe(false);
  });
});
