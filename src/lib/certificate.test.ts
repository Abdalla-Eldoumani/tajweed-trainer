import { describe, it, expect } from "vitest";
import { getCompletedJuz, pagesOf } from "@/lib/certificate";
import { versesForJuz } from "@/lib/navigation";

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

describe("the pages of a picture", () => {
  it("has a juz's own pages, and all of them for the whole mushaf", () => {
    expect(pagesOf(1)).toEqual([1, 21]);
    expect(pagesOf(30)).toEqual([582, 604]);
    expect(pagesOf(null)).toEqual([1, 604]);
  });

  it("leaves no page out between one juz and the next", () => {
    for (let juz = 2; juz <= 30; juz++) expect(pagesOf(juz)[0]).toBe(pagesOf(juz - 1)[1] + 1);
  });
});
