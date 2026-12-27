// The verses that the lessons and the questions quote. They come with the site, so they need no request and are
// there offline.

import verseGlyphs from "@/data/verse-glyphs.json";
import { parseWord, type GlyphVerse, type RawWord } from "./glyphs";
import { getVerseSnapshotByKey } from "./verse-snapshots";
import { spokenWords } from "./verse-words";

const GLYPHS = verseGlyphs as unknown as Record<string, { p: number; w: RawWord[] }>;

export interface QuotedVerse extends GlyphVerse {
  /** Each word's own letters, and the same with the coloured markup. The marker has none. */
  texts: string[];
  markup: string[];
}

export function quotedVerse(key: string): QuotedVerse | undefined {
  const glyphs = GLYPHS[key];
  const snapshot = getVerseSnapshotByKey(key);
  if (!glyphs || !snapshot) return undefined;
  const spoken = spokenWords(snapshot.tajweedHtml);
  return {
    page: glyphs.p,
    words: glyphs.w.map(parseWord),
    texts: spoken.map(({ text }) => text),
    markup: spoken.map(({ html }) => html),
  };
}
