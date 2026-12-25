import { describe, it, expect } from "vitest";
import { getColorForClass, ruleColor } from "@/lib/tajweed-colors";

describe("rule colours", () => {
  it("names the rule behind a class from the verse markup", () => {
    expect(getColorForClass("qalaqah")).toMatchObject({ nameEn: "Qalqalah", group: "qalqalah" });
    expect(getColorForClass("not-a-rule")).toBeUndefined();
  });

  it("takes the colour from whichever theme is on", () => {
    expect(ruleColor("qalaqah")).toBe("var(--tajweed-qalaqah)");
  });
});
