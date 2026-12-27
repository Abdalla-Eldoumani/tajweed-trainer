/**
 * The Qur'an's text the way a font should draw it. Quran.com writes the sukoon as U+0652, and the fonts made
 * for the Qur'an draw that one as the small circle over a letter that isn't said. The mushaf's sukoon is the
 * head of a khaa, U+06E1. The King Fahd Complex's own text has it in the same 37,148 places, verse by verse.
 *
 * Only for what's drawn. What a screen reader, a search or a copy gets stays as it came.
 */
export const drawn = (text: string) => text.replaceAll("\u0652", "\u06e1");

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
