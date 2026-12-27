const OPEN: Record<string, string> = { "\u064b": "\u08f0", "\u064c": "\u08f1", "\u064d": "\u08f2" };
// Before any letter but the six of the throat, baa and hamzat al-wasl. The noon of a tanween is said clearly before
// the six, with a kasrah before the wasl, and as a small meem before baa.
const BEFORE_THE_OTHERS = /[\u064b-\u064d](?=\S*\s+[\u062a-\u062c\u062f-\u0638\u0641-\u0646\u0648\u064a])/g;
const LAST = /[\u064b-\u064d](?![^]*[\u064b-\u064d])/;

/**
 * The Qur'an's text the way a font should draw it. Quran.com's differs from the King Fahd Complex's in two marks.
 * It writes the sukoon as U+0652, which the fonts made for the Qur'an draw as the small circle over a letter that
 * isn't said, and the mushaf has the head of a khaa, U+06E1. And it writes every tanween the same, where the mushaf
 * sets the strokes of an open one apart. scripts/mushaf-glyphs.py checks both against the Complex's text, word by
 * word over the whole Qur'an.
 *
 * `open` says how the last word's tanween is, when the word after it isn't here.
 *
 * Only for what's drawn. What a screen reader, a search or a copy gets stays as it came.
 */
export function drawn(text: string, open = false): string {
  const marked = text.replaceAll("\u0652", "\u06e1").replace(BEFORE_THE_OTHERS, (tanween) => OPEN[tanween]);
  return open ? marked.replace(LAST, (tanween) => OPEN[tanween]) : marked;
}

// A letter with the marks on it.
const LETTER = /[\u0621-\u063a\u0641-\u064a\u0671][\u064b-\u065f\u0670\u06d6-\u06ed\u0640]*/g;
const VOWEL_OR_SUKOON = /[\u064b-\u0650\u0652-\u0657\u0670\u06df-\u06e4\u06ea-\u06ed]/;

/**
 * Whether a word is written the way the Qur'an is. There every letter has its vowel or its sukoon, except a madd
 * letter, a hamzat al-wasl, and a letter that merges into the next one. Other Arabic has a mark here and there.
 */
export function isQuranWord(word: string, next = ""): boolean {
  if (word.includes("\u0653")) return true;
  const letters = word.match(LETTER) ?? [];
  if (letters.length < 2) return letters.length === 1 && /[\u064b-\u0652\u0670]/.test(word);
  const after = [...letters.slice(1), next.match(LETTER)?.[0] ?? ""];
  return letters.every((letter, i) => {
    if (VOWEL_OR_SUKOON.test(letter)) return true;
    if (letter.includes("\u0651")) return false;
    if (letter[0] === "\u0671") return true;
    if (i === 0) return false;
    if ("\u0627\u0648\u064a\u0649\u0646\u0645".includes(letter[0])) return true;
    const merges = after[i][0] === letter[0] || "\u0644\u062f\u062a\u0637\u0642\u062b\u0630\u0628".includes(letter[0]);
    return merges && after[i].includes("\u0651");
  });
}
