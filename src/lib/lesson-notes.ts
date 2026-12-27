// Which letters of an example its rule is about, and what the note under them says.

import type { GlyphWord, InkedPart } from "./glyphs";
import type { Ink } from "./inks";
import type { Inking } from "./page-font";
import { quotedVerse } from "./quoted-verses";
import { getVerseSnapshotByKey } from "./verse-snapshots";
import { locateWords, markedWords } from "./verse-words";

export interface RuleLetters {
  /** Coloured letters: their inks, and the API's name for the rule when the ink alone could mean another one. */
  inks?: Ink[];
  name?: string;
  /** The rule joins two words, so it's at the end of the first and the start of the second. */
  joins?: boolean;
  /** The note of a letter that the mushaf leaves black. */
  plain?: "clear" | "light" | "hold2" | "heavy";
}

export const RULE_LETTERS: Record<string, RuleLetters> = {
  "izhar-halqi": { plain: "clear" },
  "idgham-with-ghunnah": { inks: ["silent", "nose"], name: "idgham_ghunnah", joins: true },
  "idgham-without-ghunnah": { inks: ["silent"], name: "idgham_wo_ghunnah" },
  iqlab: { inks: ["nose"], name: "iqlab" },
  ikhfaa: { inks: ["nose"], name: "ikhafa" },
  "ikhfaa-shafawi": { inks: ["nose"], name: "ikhafa_shafawi" },
  "idgham-shafawi": { inks: ["nose"], name: "idgham_shafawi" },
  "izhar-shafawi": { plain: "clear" },
  "noon-mushaddad": { inks: ["nose"], name: "ghunnah" },
  "meem-mushaddad": { inks: ["nose"], name: "ghunnah" },
  "qalqalah-sughra": { inks: ["bounce"] },
  "qalqalah-wusta": { inks: ["bounce"] },
  "qalqalah-kubra": { inks: ["bounce"] },
  "madd-tabeeee": { plain: "hold2" },
  "madd-muttasil": { inks: ["hold45"] },
  "madd-munfasil": { inks: ["hold45"] },
  "madd-arid": { inks: ["hold246"] },
  "madd-lazim": { inks: ["hold6"] },
  "madd-badal": { plain: "hold2" },
  "madd-leen": { inks: ["hold246"] },
  "laam-qamariyyah": { plain: "clear" },
  "laam-shamsiyyah": { inks: ["silent"], name: "laam_shamsiyah" },
  heavy: { inks: ["heavy"] },
  "heavy-plain": { plain: "heavy" },
  light: { plain: "light" },
};

/** What a whole lesson is about: names of rules, whole inks, and notes of letters that stay black. */
const LESSON_LETTERS: Record<string, string[]> = {
  "noon-sakinah": ["iqlab", "ikhafa", "idgham_ghunnah", "idgham_wo_ghunnah", "clear"],
  "meem-sakinah": ["ikhafa_shafawi", "idgham_shafawi", "clear"],
  ghunnah: ["nose"],
  qalqalah: ["bounce"],
  madd: ["hold2", "hold246", "hold45", "hold6"],
  "laam-raa": ["heavy", "light", "laam_shamsiyah", "clear"],
  "tafkheem-tarqeeq": ["heavy", "light"],
};

export const inkingOf = ({ inks }: RuleLetters): Inking => (inks ? (inks.join("_") as Inking) : "plain");

/** The parts of some words that a rule is about. `first` and `last` are the words the example marks. */
export function lettersOf(rule: RuleLetters, words: readonly GlyphWord[], first: number, last: number): Set<InkedPart> {
  const own = words.slice(first, last + 1).map(({ parts }) => parts);
  if (rule.plain) return new Set(own.flat().filter(({ ink, rules }) => ink === "plain" && rules.includes(rule.plain!)));

  const inked = own.map((parts) => parts.filter(({ ink }) => ink !== "plain" && rule.inks!.includes(ink)));
  // Where the API's name couldn't be matched to a letter, its ink has to do.
  const isNamed = (part: InkedPart) => part.rules.includes(rule.name!);
  const named = rule.name && inked.flat().some(isNamed) ? inked.map((parts) => parts.filter(isNamed)) : inked;
  if (!rule.joins) return new Set(named.flat());
  return new Set(
    named.flatMap((parts, i) => [...(i < named.length - 1 ? parts.slice(-1) : []), ...(i > 0 ? parts.slice(0, 1) : [])]),
  );
}

const NO_RULE: RuleLetters = { inks: [] };

export interface Quoted {
  page: number;
  /** The first and last word of the quote in its verse, and how many words the verse has. */
  first: number;
  last: number;
  total: number;
  words: GlyphWord[];
  texts: string[];
  markup: string[];
  letters: RuleLetters;
  noted: Set<InkedPart>;
}

/** Words copied from a verse, with the letters a rule is about. `marked` is the words in the quote the rule is about, when it isn't all of them. */
export function findQuote(verseKey: string, quote: string, rule?: string, marked?: string): Quoted | null {
  const verse = quotedVerse(verseKey);
  const snapshot = getVerseSnapshotByKey(verseKey);
  const place = snapshot && locateWords(snapshot.arabic, quote);
  if (!verse || !place) return null;
  const letters = (rule && RULE_LETTERS[rule]) || NO_RULE;
  const mark = (marked && markedWords(snapshot.arabic, { arabic: quote, highlight_word: marked })) || place;
  return {
    ...place,
    page: verse.page,
    total: verse.words.length - 1,
    words: verse.words.slice(place.first, place.last + 1),
    texts: verse.texts.slice(place.first, place.last + 1),
    markup: verse.markup.slice(place.first, place.last + 1),
    letters,
    noted: lettersOf(letters, verse.words, mark.first, mark.last),
  };
}

export interface Answered extends Quoted {
  inking: Inking;
}

/**
 * The words of a question, with the letters to note once it's answered: those of the rule its explanation is about,
 * or else all that the lesson is about. A question on the makharij or the stops has none.
 */
export function answeredWords(moduleId: string, verseKey: string, quote: string, rule: string): Answered | null {
  const own = findQuote(verseKey, quote, rule);
  if (!own) return null;
  if (own.noted.size > 0) return { ...own, inking: inkingOf(own.letters) };
  const about = LESSON_LETTERS[moduleId] ?? [];
  const noted = own.words.flatMap(({ parts }) => parts.filter(({ ink, rules }) => about.includes(ink) || rules.some((name) => about.includes(name))));
  return { ...own, noted: new Set(noted), inking: "full" };
}
