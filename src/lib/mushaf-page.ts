// A page of the mushaf as lines of words. Each word has its glyph, its own letters and its place in a verse.

import type { GlyphPage, GlyphWord } from "./glyphs";
import { toArabicIndic } from "./utils";
import { spokenWords } from "./verse-words";

/** The widest line of all 604 pages is 17 em, so every line is given that much and its words are spread over it. */
const FULL = 17.02;
/** Between two words that aren't spread, in em. */
const SPACE = 0.1;
/** A line that fills less than this much of the page stands in the middle, like the last line of a surah. */
const SHORT = 0.8;

export interface PageWord {
  /** Place on the page, counted from 0. */
  at: number;
  verse: string;
  /** Place in the verse, counted from 0. The verse's marker comes after its last word. */
  word: number;
  marker: boolean;
  glyph: GlyphWord;
  text: string;
  /** The word in coloured text, for when the font isn't here. */
  markup: string;
}

export type PageLine =
  | { kind: "words"; words: PageWord[]; /** Before each word but the first, in em. */ space: number }
  | { kind: "surah" | "basmala"; surah: number };

export interface PageSetting {
  lines: PageLine[];
  /** How wide the page is, in em. */
  full: number;
}

const natural = (words: readonly PageWord[]) => words.reduce((sum, { glyph }) => sum + glyph.width, 0);

/** What a verse's marker reads as when its own glyph can't be drawn. */
export const markerText = (ayah: number) => `\u06dd${toArabicIndic(ayah)}`;

/** `markup` is the coloured text of each verse on the page. */
export function setPage(page: GlyphPage, markup: Readonly<Record<string, string>>): PageSetting {
  const words: PageWord[] = [];
  for (const { key, words: count } of page.verses) {
    const spoken = spokenWords(markup[key] ?? "");
    const ayah = Number(key.split(":")[1]);
    for (let word = 0; word < count; word++) {
      const marker = word === count - 1;
      words.push({
        at: words.length,
        verse: key,
        word,
        marker,
        glyph: page.words[words.length],
        text: marker ? toArabicIndic(ayah) : (spoken[word]?.text ?? ""),
        markup: marker ? markerText(ayah) : (spoken[word]?.html ?? ""),
      });
    }
  }

  // The two opening pages have shorter lines, each of its own length, so their letters are larger.
  const widest = Math.max(...rows(page.lines, words).map(natural));
  const opening = widest < FULL * SHORT;
  const full = opening ? widest * 1.12 : FULL;

  let next = 0;
  const lines = page.lines.map((count, i): PageLine => {
    if (count === 0) {
      const surah = Number(words[next].verse.split(":")[0]);
      return { kind: page.lines[i - 1] === 0 ? "basmala" : "surah", surah };
    }
    const own = words.slice(next, (next += count));
    const width = natural(own);
    return { kind: "words", words: own, space: !opening && width / full > SHORT ? (full - width) / (count - 1) : SPACE };
  });
  return { lines, full };
}

function rows(lines: readonly number[], words: readonly PageWord[]): PageWord[][] {
  let next = 0;
  return lines.filter((count) => count > 0).map((count) => words.slice(next, (next += count)));
}

/** The same words in lines for a narrower page, each as full as it gets. A verse's marker stays with its last word. */
export function flow(words: readonly PageWord[], full: number): PageWord[][] {
  const lines: PageWord[][] = [];
  let line: PageWord[] = [];
  let width = 0;
  for (let i = 0; i < words.length; ) {
    const unit = words[i + 1]?.marker ? words.slice(i, i + 2) : [words[i]];
    const own = natural(unit) + SPACE * unit.length;
    if (line.length > 0 && width + own > full) {
      lines.push(line);
      line = [];
      width = 0;
    }
    line.push(...unit);
    width += own;
    i += unit.length;
  }
  if (line.length > 0) lines.push(line);
  return lines;
}
