import { describe, it, expect } from "vitest";
import { search } from "@/lib/search";

describe("search", () => {
  it("opens a verse on its own page of the mushaf", () => {
    expect(search("18:10").map((r) => r.href)).toEqual(["/mushaf/page/294?v=18:10"]);
    expect(search("١٨:١٠")).toEqual(search("18:10"));
  });

  it("has no verse 18:111, since the surah ends at 110", () => {
    expect(search("18:111")).toEqual([]);
  });

  it.each([
    ["الادغام", "الإدغام"],
    ["الاخفاء", "الإخفاء"],
    ["ikhfa", "ikhfa'"],
  ])("finds the same rules for %s and %s", (quick, full) => {
    const ids = search(quick).map((r) => r.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids).toEqual(search(full).map((r) => r.id));
  });

  it.each(["al-a'raf", "Al-A’raf", "al-araf"])("finds surah 7 for %s", (typed) => {
    expect(search(typed)[0].title.en).toBe("7. Al-A'raf");
  });
});
