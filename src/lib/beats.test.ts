import { describe, expect, it } from "vitest";
import { beatsOf, beatsPhrase } from "./beats";

describe("beatsOf", () => {
  it("reads every way the lessons write a length", () => {
    expect(beatsOf(2)).toEqual([2]);
    expect(beatsOf("4-5")).toEqual([4, 5]);
    expect(beatsOf("2, 4, or 6")).toEqual([2, 4, 6]);
    expect(beatsOf("2/4/6")).toEqual([2, 4, 6]);
    expect(beatsOf("not held")).toEqual([]);
  });
});

describe("beatsPhrase", () => {
  it("puts the choices in words", () => {
    expect(beatsPhrase([1], false)).toBe("1 beat");
    expect(beatsPhrase([2], false)).toBe("2 beats");
    expect(beatsPhrase([4, 5], false)).toBe("4 or 5 beats");
    expect(beatsPhrase([2, 4, 6], false)).toBe("2, 4 or 6 beats");
  });

  it("uses the Arabic dual for two", () => {
    expect(beatsPhrase([2], true)).toBe("حركتان");
    expect(beatsPhrase([4, 5], true)).toBe("٤ أو ٥ حركات");
    expect(beatsPhrase([2, 4, 6], true)).toBe("حركتان أو ٤ أو ٦ حركات");
  });
});
