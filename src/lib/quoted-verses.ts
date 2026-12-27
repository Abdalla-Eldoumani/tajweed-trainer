// The verses that the lessons and the questions quote. They come with the site, so they need no request and are
// there offline.

import verseGlyphs from "@/data/verse-glyphs.json";
import { parseWords, type GlyphVerse, type RawWord } from "./glyphs";
import { markerText, textWords } from "./text-inks";
import { getVerseSnapshotByKey } from "./verse-snapshots";

const GLYPHS = verseGlyphs as unknown as Record<string, { p: number; o?: number[]; w: RawWord[] }>;

export interface QuotedVerse extends GlyphVerse {
  /** Each word's own letters, and how it's drawn when the font isn't here. The marker only has the second. */
  texts: string[];
  markup: string[];
}

export function quotedVerse(key: string): QuotedVerse | undefined {
  const glyphs = GLYPHS[key];
  const snapshot = getVerseSnapshotByKey(key);
  if (!glyphs || !snapshot) return undefined;
  return wholeVerse(key, { page: glyphs.p, words: parseWords(glyphs.w, glyphs.o) }, snapshot.tajweedHtml);
}

/** A verse's glyphs together with its text. */
export function wholeVerse(key: string, glyphs: GlyphVerse, html: string): QuotedVerse {
  const words = textWords(html, glyphs.words);
  return {
    ...glyphs,
    texts: words.map(({ text }) => text),
    markup: [...words.map(({ markup }) => markup), markerText(Number(key.split(":")[1]))],
  };
}
