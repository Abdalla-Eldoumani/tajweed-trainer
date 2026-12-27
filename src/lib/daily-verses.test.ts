import { describe, expect, it } from "vitest";
import { DAILY_VERSES } from "./daily-verses";
import type { InkedPart } from "./glyphs";
import { quotedVerse } from "./quoted-verses";
import { layOutVerse } from "./verse-layout";

// The width of each note in its own font, in em. The wider of the English and the Arabic.
const WIDTHS: Record<InkedPart["ink"], number> = {
  silent: 2.24,
  hold2: 2.09,
  hold246: 4.31,
  hold45: 3.54,
  hold6: 2.11,
  nose: 2.31,
  heavy: 2.11,
  bounce: 2.45,
  plain: 0,
};

// What the home page has for the verse on two phones, a tablet and a laptop, and the size of the notes there.
const PLACES = [
  { width: 288, noteSize: 17 },
  { width: 343, noteSize: 17 },
  { width: 704, noteSize: 20 },
  { width: 1208, noteSize: 20 },
];

describe("the verses of the home page", () => {
  it.each(DAILY_VERSES)("%s has room for its notes", (key) => {
    const { words } = quotedVerse(key)!;
    const inked = words.flatMap(({ parts }) => parts.filter(({ ink }) => ink !== "plain"));
    for (const { width, noteSize } of PLACES) {
      const { lines, dropped } = layOutVerse(words, {
        width,
        min: 42,
        max: 128,
        noteSize,
        spread: true,
        noteFor: ({ ink }) => (ink === "plain" ? null : ink),
        measure: (ink) => WIDTHS[ink as InkedPart["ink"]] * noteSize,
      });
      const noted = new Set(lines.flatMap(({ notes }) => notes.flatMap(({ parts }) => parts)));
      // Where it's crowded, a heavy or a silent letter may go without. The others say how long to hold.
      const without = inked.filter((part) => !noted.has(part)).map(({ ink }) => ink);
      expect(without.filter((ink) => ink !== "heavy" && ink !== "silent")).toEqual([]);
      expect(dropped, `at ${width}px`).toBeLessThanOrEqual(width < 1000 ? 2 : 1);
    }
  });
});
