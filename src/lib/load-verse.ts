// Any verse of the Qur'an, drawn the way the mushaf has it. The verses that the lessons quote come with the site,
// and the others are fetched once.

import { loadGlyphVerse } from "./glyphs";
import { quotedVerse, type QuotedVerse } from "./quoted-verses";
import { getTajweedVerse } from "./quran-api";
import { spokenWords } from "./verse-words";

const here = new Map<string, QuotedVerse>();
const coming = new Map<string, Promise<QuotedVerse>>();

/** The verse if it needs no request. */
export function verseAtHand(key: string): QuotedVerse | undefined {
  const verse = here.get(key) ?? quotedVerse(key);
  if (verse) here.set(key, verse);
  return verse;
}

export function loadVerse(key: string): Promise<QuotedVerse> {
  let verse = coming.get(key);
  if (!verse) {
    verse = Promise.all([loadGlyphVerse(key), getTajweedVerse(key)]).then(([glyphs, html]) => {
      const spoken = spokenWords(html);
      const whole = { ...glyphs, texts: spoken.map(({ text }) => text), markup: spoken.map(({ html }) => html) };
      here.set(key, whole);
      return whole;
    });
    // A failed load shouldn't stick, and one that worked is in `here`.
    verse.catch(() => {}).then(() => coming.delete(key));
    coming.set(key, verse);
  }
  return verse;
}
