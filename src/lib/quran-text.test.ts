import { describe, expect, it } from "vitest";
import snapshots from "@/data/verse-snapshots.json";
import { drawn, isQuranWord } from "./quran-text";

const SUKOON = "\u0652";
const HEAD_OF_KHAA = "\u06e1";
const SILENT_CIRCLE = "\u06df";
const count = (text: string, char: string) => text.split(char).length - 1;

describe("drawn", () => {
  it("draws the sukoon as the mushaf does, not as the circle of a silent letter", () => {
    // min, with a sukoon on its noon
    expect(drawn("\u0645\u0650\u0646\u0652")).toBe("\u0645\u0650\u0646\u06e1");
  });

  it("changes nothing else in the verses the lessons quote", () => {
    for (const { arabic } of Object.values(snapshots)) {
      const shown = drawn(arabic);
      expect(count(shown, HEAD_OF_KHAA)).toBe(count(arabic, SUKOON));
      expect(count(shown, SUKOON)).toBe(0);
      expect(count(shown, SILENT_CIRCLE)).toBe(count(arabic, SILENT_CIRCLE));
      expect(shown.replaceAll(HEAD_OF_KHAA, SUKOON)).toBe(arabic);
    }
  });
});

describe("isQuranWord", () => {
  it("knows every word of the verses the lessons quote", () => {
    for (const { arabic } of Object.values(snapshots)) {
      // Pause signs and the signs for a sajdah or a quarter stand by themselves.
      const words = arabic.split(" ").filter((word) => /[\u0621-\u064a]/.test(word));
      expect(words.filter((word, i) => !isQuranWord(word, words[i + 1]))).toEqual([]);
    }
  });

  it("leaves other Arabic alone, whatever marks it has", () => {
    // From the Arabic lessons.
    for (const word of ["\u064a\u064f\u0633\u0643\u0651\u064e\u0646", "\u0641\u064f\u062e\u0651\u0650\u0645\u062a", "\u0648\u0633\u064f\u0645\u0651\u064a", "\u0645\u0631\u0642\u0651\u0642\u064b\u0627", "\u0633\u062a\u0651\u064b\u0627", "\u0623\u0646\u0651"]) {
      expect(isQuranWord(word)).toBe(false);
    }
  });
});
