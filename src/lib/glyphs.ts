// The words of the mushaf as the page fonts draw them. scripts/mushaf-glyphs.py writes the files.

import { INKS, PALETTE_ENTRIES, type Ink } from "./inks";
import { pageForVerse } from "./navigation";

/** A coloured part of a word. Lengths are in em, x from the left of the word and y down from the baseline. */
export interface InkedPart {
  /** "plain" is a letter the mushaf leaves black. Only the quoted verses have those, for the lessons. */
  ink: Ink | "plain";
  x: number;
  y: number;
  /** The API's names for the rule, or none where they couldn't be matched to this part. For a plain letter, its note. */
  rules: string[];
}

export interface GlyphWord {
  glyph: string;
  width: number;
  /** How far it goes below the baseline. */
  depth: number;
  parts: InkedPart[];
}

export interface GlyphPage {
  /** How many words each line has. 0 is a surah's name or a basmala. */
  lines: number[];
  verses: { key: string; words: number }[];
  words: GlyphWord[];
}

export interface GlyphVerse {
  page: number;
  /** The words, and the verse's marker last. */
  words: GlyphWord[];
}

// The order in scripts/mushaf-glyphs.py. The API splits the obligatory madd in two, and the last four are the
// notes of plain letters.
const RULES = [
  "ham_wasl", "slnt", "laam_shamsiyah", "idgham_mutajanisayn", "idgham_mutaqaribayn", "ghunnah",
  "madda_normal", "madda_permissible", "madda_necessary", "madda_obligatory_mottasel",
  "madda_obligatory_monfasel", "qalaqah", "ikhafa", "ikhafa_shafawi", "iqlab", "idgham_shafawi",
  "idgham_ghunnah", "idgham_wo_ghunnah", "clear", "hold2", "light", "heavy",
];

const INK_OF = new Map(INKS.flatMap((ink) => PALETTE_ENTRIES[ink].map((entry) => [entry, ink] as const)));

type RawPart = number[];
export type RawWord = [string, number, number, ...RawPart[]];

export interface RawPage {
  l: number[];
  v: (string | number)[];
  w: RawWord[];
}

export function parseWord([glyph, width, depth, ...parts]: RawWord): GlyphWord {
  return {
    glyph,
    width: width / 100,
    depth: depth / 100,
    parts: parts.map(([entry, x, y, ...rules]) => ({
      ink: INK_OF.get(entry) ?? "plain",
      x: x / 100,
      y: y / 100,
      rules: rules.map((i) => RULES[i]),
    })),
  };
}

export function parsePage(raw: RawPage): GlyphPage {
  const verses = [];
  for (let i = 0; i < raw.v.length; i += 2) verses.push({ key: String(raw.v[i]), words: Number(raw.v[i + 1]) });
  return { lines: raw.l, verses, words: raw.w.map(parseWord) };
}

const pages = new Map<number, Promise<GlyphPage>>();

export function loadGlyphPage(page: number): Promise<GlyphPage> {
  let loading = pages.get(page);
  if (!loading) {
    loading = fetch(`/mushaf/glyphs/${page}`).then((response) => {
      if (!response.ok) throw new Error(`No glyphs for page ${page}: ${response.status}`);
      return response.json().then(parsePage);
    });
    // A failed load shouldn't stick.
    loading.catch(() => pages.delete(page));
    pages.set(page, loading);
  }
  return loading;
}

/** The words of one verse, its marker last. */
export async function loadGlyphVerse(key: string): Promise<GlyphVerse> {
  const [surah, ayah] = key.split(":").map(Number);
  const page = pageForVerse(surah, ayah);
  const { verses, words } = await loadGlyphPage(page);
  let at = 0;
  for (const verse of verses) {
    if (verse.key === key) return { page, words: words.slice(at, at + verse.words) };
    at += verse.words;
  }
  throw new Error(`${key} isn't on page ${page}`);
}
