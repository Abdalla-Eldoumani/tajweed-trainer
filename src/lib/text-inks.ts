// The text version of a verse, for when the mushaf's own font isn't here, in the same inks as the font.
//
// The API's colours can't be used as they are. They cover both letters of a merge where the mushaf inks one of them,
// or only the tanween, and they have no name for the heavy letters or for what a stop sign changes. All of that
// follows from the letters, so it's worked out here. Over the whole Qur'an 77,262 of 77,429 words come out in
// the inks of the page fonts. Most of the others have another stop sign in the two editions.

import { INKS, type Ink } from "./inks";
import { drawn } from "./quran-text";
import { toArabicIndic } from "./utils";
import { spokenWords } from "./verse-words";

interface Letter {
  /** The letter and the marks on it. A small alif, a tanween and a small meem count as letters. */
  text: string;
  rule: string | null;
  /** The start of a word, where a merge from the word before it lands. */
  lands: boolean;
  ink: Ink | null;
}

const ALIF = "\u0627";
const WASL = "\u0671";
const RAA = "\u0631";
const LAAM = "\u0644";
const MEEM = "\u0645";
const NOON = "\u0646";
const HAA = "\u0647";
const SAAD = "\u0635";
const SMALL_SEEN = "\u06dc";
const WAW = "\u0648";
const YAA = "\u064a\u0649";
const TATWEEL = "\u0640";
const SMALL_ALIF = "\u0670\u0672";
const SMALL_MEEM = "\u06e2\u06ed";
const TANWEEN = "\u064b\u064c\u064d";
const FATHAH = "\u064e";
const DAMMAH = "\u064f";
const KASRAH = "\u0650";
const SHADDAH = "\u0651";
const SUKOON = "\u0652";
const SILENT_CIRCLE = "\u06df";
/** They tell a reciter to stop. The one that says not to stop, U+06D9, isn't here. */
const STOP = /[\u06d6-\u06d8\u06da\u06db]/;
const BOUNCING = "\u0642\u0637\u0628\u062c\u062f";
const ALWAYS_HEAVY = "\u062e\u0635\u0636\u063a\u0637\u0642\u0638";

const STARTS_A_LETTER = /[\u0621-\u063a\u0640-\u064d\u0670-\u0672\u06d6-\u06dc\u06e2\u06e5-\u06e8\u06ed\u200c ]/;
const ISNT_SAID = /[\u0640\u06d6-\u06dc\u200c ]/;

function readWord(html: string): Letter[] {
  const letters: (Letter & { tag: number })[] = [];
  const open: { rule: string; tag: number }[] = [];
  let tags = 0;
  for (const [part, rule] of html.matchAll(/<tajweed class="?(\w+)"?>|<[^>]*>|[^<>]/g)) {
    if (rule) open.push({ rule, tag: tags++ });
    else if (part.startsWith("<")) open.pop();
    // The other marks belong to the letter before them, whatever tag they're in.
    else if (!STARTS_A_LETTER.test(part) && letters.length > 0) letters.at(-1)!.text += part;
    else {
      const { rule = null, tag = -1 } = open.at(-1) ?? {};
      letters.push({ text: part, rule, tag, lands: tag !== -1 && (letters[0]?.tag ?? tag) === tag, ink: null });
    }
  }
  return letters;
}

/** The ink that the letter's own rule gives it. */
function inkOfRule({ text, rule, lands }: Letter, meetsNoon: boolean): Ink | null {
  if (rule === null || ISNT_SAID.test(text[0])) return null;
  const isNoon = text[0] === NOON || TANWEEN.includes(text[0]);
  switch (rule) {
    case "ikhafa":
      return isNoon && !lands ? "nose" : null;
    case "ikhafa_shafawi":
      return text[0] === MEEM && !lands ? "nose" : null;
    case "iqlab":
      return SMALL_MEEM.includes(text[0]) ? "nose" : text === NOON && !lands ? "silent" : null;
    case "idgham_shafawi":
      return lands ? "nose" : null;
    case "idgham_ghunnah":
      // A noon that meets another noon stays black, like a meem that meets a meem.
      return lands ? "nose" : isNoon && !(text[0] === NOON && meetsNoon) ? "silent" : null;
    case "idgham_wo_ghunnah":
      return isNoon && !lands ? "silent" : null;
    case "ghunnah":
      return "nose";
    case "qalaqah":
      return "bounce";
    case "madda_normal":
      return "hold2";
    case "madda_permissible":
      return "hold246";
    case "madda_necessary":
      return "hold6";
    default:
      return rule.startsWith("madda") ? "hold45" : "silent";
  }
}

/** Letters that aren't said, where the API doesn't say so. */
function silence(said: Letter[]): void {
  said.forEach((letter, i) => {
    const next = said[i + 1];
    const seat = (WAW + YAA).includes(letter.text) && next && SMALL_ALIF.includes(next.text[0]) && next.ink !== null && i + 2 < said.length;
    // The laam of lin-naas
    const merges = letter.text === LAAM && next?.text.includes(SHADDAH) && next.text[0] !== LAAM;
    if (seat || (letter.ink === null && (merges || letter.text.includes(SILENT_CIRCLE)))) letter.ink = "silent";
  });
}

/** What stopping changes: the madd or the leen before the last letter, and the last letter itself. */
function stopOn(said: Letter[]): void {
  const last = said.findLastIndex(({ text }) => !(TANWEEN + SMALL_MEEM).includes(text[0]));
  const end = said[last];
  const before = said[last - 1];
  if (!before || end.ink === "silent" || (ALIF + YAA + SMALL_ALIF).includes(end.text[0])) return;
  if (end.ink === null && BOUNCING.includes(end.text[0])) end.ink = "bounce";
  if (end.ink === "nose" && end.text.length === 1) end.ink = null;
  const held = SMALL_ALIF.includes(before.text[0]) || before.text === ALIF || ((WAW + YAA).includes(before.text[0]) && ["", SUKOON].includes(before.text.slice(1)));
  if (held && (before.ink === null || before.ink === "hold2")) before.ink = "hold246";
}

/** The last vowel before a letter, in its word or at the end of the one before it. */
function vowelBefore(said: Letter[], i: number, wordBefore: string): string | undefined {
  for (let k = i - 1; k >= 0; k--) {
    if (SMALL_ALIF.includes(said[k].text[0])) return FATHAH;
    const vowel = said[k].text.match(/[\u064e-\u0650]/);
    if (vowel) return vowel[0];
  }
  return wordBefore.match(/[\u064b-\u0650\u0670](?!.*[\u064b-\u0650\u0670])/)?.[0].replace("\u064d", KASRAH);
}

function isHeavyRaa(said: Letter[], i: number, wordBefore: string, stops: boolean): boolean {
  const { text } = said[i];
  const before = said[i - 1]?.text ?? "";
  const next = said[i + 1]?.text ?? "";
  const tanween = next !== "" && TANWEEN.includes(next[0]) ? next[0] : "";
  if (stops && i + (tanween ? 2 : 1) === said.length) {
    // Without its vowel it goes by what's before it, and a sakin yaa makes it light.
    const yaa = before !== "" && YAA.includes(before[0]) && ["", SUKOON].includes(before.slice(1));
    return !yaa && vowelBefore(said, i, wordBefore) !== KASRAH;
  }
  if (text.includes(FATHAH) || text.includes(DAMMAH)) return true;
  if (tanween) return tanween !== "\u064d";
  // U+06EA is the imalah of 11:41, a fathah that leans to a kasrah.
  if (text.includes(KASRAH) || text.includes("\u06ea")) return false;
  // Sakin: a kasrah from the word before doesn't reach it, and a heavy letter after it keeps it heavy.
  if (before[0] === WASL || (next !== "" && ALWAYS_HEAVY.includes(next[0]) && !next.includes(KASRAH))) return true;
  return vowelBefore(said, i, wordBefore) !== KASRAH;
}

/** The laam of the Name of Allah, after a fathah or a dammah. */
function isHeavyLaam(said: Letter[], i: number, wordBefore: string): boolean {
  if (said[i].text[0] !== LAAM || said[i + 1]?.text[0] !== HAA) return false;
  const word = said.map(({ text }) => text[0]).join("");
  return /^(.|\u0621\u0627)?\u0671?\u0644\u0644\u0647\u0645?$/.test(word) && vowelBefore(said, i, wordBefore) !== KASRAH;
}

/** A word's letters with their inks. There's no word after it at the end of a verse, where you stop. */
export function inkLetters(html: string, wordBefore = "", wordAfter = ""): Letter[] {
  const letters = readWord(html);
  letters.forEach((letter, i) => {
    // A saad with a small seen over it is read with the seen.
    const isSeen = letter.text[0] === SAAD && letters[i + 1]?.text[0] === SMALL_SEEN;
    letter.ink = isSeen ? "silent" : inkOfRule(letter, wordAfter[0] === NOON);
  });
  const said = letters.filter(({ text }) => !ISNT_SAID.test(text[0]));
  const stopSign = STOP.test(html);
  silence(said);
  if (stopSign) stopOn(said);
  // The hamzah that it would be held for is in the next verse.
  if (wordAfter === "") for (let i = said.length - 1; said[i]?.ink === "hold45"; i--) said[i].ink = null;
  said.forEach((letter, i) => {
    if (letter.ink !== null) return;
    const [own] = letter.text;
    const heavy = ALWAYS_HEAVY.includes(own) || (own === RAA && isHeavyRaa(said, i, wordBefore, stopSign || wordAfter === "")) || isHeavyLaam(said, i, wordBefore);
    if (heavy) letter.ink = "heavy";
  });
  return letters;
}

export interface TextWord {
  /** The word as Quran.com spells it, for whoever searches, copies or listens. */
  text: string;
  /** The same word drawn as the mushaf has it. */
  markup: string;
}

/** The words of a verse. `opened` is whether each one's tanween is open, from the glyph data. */
export function textWords(html: string, opened: readonly { open: boolean }[] = []): TextWord[] {
  const words = spokenWords(html);
  return words.map((word, i) => {
    const letters = inkLetters(word.html, words[i - 1]?.text, words[i + 1]?.text);
    let markup = "";
    let ink: Ink | null = null;
    for (const letter of letters) {
      if (letter.ink !== ink) markup += (ink ? "</i>" : "") + (letter.ink ? `<i class="t-${letter.ink}">` : "");
      ink = letter.ink;
      markup += letter.text;
    }
    return { text: word.text, markup: drawn(markup + (ink ? "</i>" : ""), opened[i]?.open) };
  });
}

/** A verse's marker: its number inside the sign for the end of a verse. */
export const markerText = (ayah: number) => `\u06dd${toArabicIndic(ayah)}`;

/** Colours the inks that a word shows: all of them, or the ones in a class like ink-silent_nose. */
export const textInksCss = (): string =>
  INKS.map((ink) => `.q-text-version:is(.ink-full,.ink-${ink},[class*="ink-${ink}_"],[class$="_${ink}"]) .t-${ink}{color:var(--letter-${ink})}`).join("");
