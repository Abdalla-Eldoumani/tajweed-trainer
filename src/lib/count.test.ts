import { describe, expect, it } from "vitest";
import { count } from "./count";

describe("count", () => {
  it("has two forms in English", () => {
    expect(count("verse", 1, "en")).toBe("1 verse");
    expect(count("verse", 0, "en")).toBe("0 verses");
    expect(count("verse", 6236, "en")).toBe("6,236 verses");
  });

  it("counts days the way Arabic does", () => {
    expect([1, 2, 3, 10, 11, 99, 100, 103].map((n) => count("day", n, "ar"))).toEqual([
      "يوم واحد", "يومان", "٣ أيام", "١٠ أيام", "١١ يومًا", "٩٩ يومًا", "١٠٠ يوم", "١٠٣ أيام",
    ]);
  });

  it("has another two after a verb or a preposition", () => {
    expect(count("verse", 2, "ar", true)).toBe("آيتين");
    expect(count("verse", 3, "ar", true)).toBe("٣ آيات");
  });
});
