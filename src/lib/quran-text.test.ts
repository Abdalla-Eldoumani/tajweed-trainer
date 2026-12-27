import { describe, expect, it } from "vitest";
import snapshots from "@/data/verse-snapshots.json";
import { quotedVerse } from "./quoted-verses";
import { drawn, isQuranWord } from "./quran-text";

const SUKOON = "\u0652";
const HEAD_OF_KHAA = "\u06e1";
const SILENT_CIRCLE = "\u06df";
const TANWEEN = "\u064b\u064c\u064d";
const OPEN = "\u08f0\u08f1\u08f2";
const count = (text: string, char: string) => text.split(char).length - 1;
const closed = (text: string) => text.replace(/[\u08f0-\u08f2]/g, (mark) => TANWEEN[OPEN.indexOf(mark)]);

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
      expect(closed(shown).replaceAll(HEAD_OF_KHAA, SUKOON)).toBe(arabic);
    }
  });

  // The glyph data has them from the King Fahd Complex's own text.
  it("opens the same tanweens as the mushaf", () => {
    for (const key of Object.keys(snapshots)) {
      const { texts, words } = quotedVerse(key)!;
      const isOpen = (word: string) => /[\u08f0-\u08f2]/.test(word);
      const inVerse = drawn(texts.join(" ")).split(" ").map(isOpen);
      // Two words that a reciter says as one have a space in them.
      const expected = texts.flatMap((text, i) => text.split(" ").map((_, k, all) => words[i].open && k === all.length - 1));
      // The last word goes by the verse after it.
      expect(inVerse.slice(0, -1), key).toEqual(expected.slice(0, -1));
      expect(texts.map((text, i) => isOpen(drawn(text, words[i].open))), key).toEqual(texts.map((_, i) => words[i].open));
    }
  });

  it("draws a clear tanween closed and a hidden one open", () => {
    const said = (key: string, first: number, last: number) => quotedVerse(key)!.texts.slice(first - 1, last).join(" ");
    // A tanween before haa, and one before meem.
    expect(drawn(said("9:109", 16, 17))).not.toMatch(/[\u08f0-\u08f2]/);
    expect(drawn(said("105:4", 2, 3))).toMatch(/\u08f2/);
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
