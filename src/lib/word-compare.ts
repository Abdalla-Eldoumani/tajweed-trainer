// Whether a word that somebody typed is the word of the verse. The Qur'an is spelled the way Uthman's mushafs were, and
// nobody's keyboard has all of that: the small alif of ٱلْكِتَـٰبُ, the alif with a wasl over it, the silent alif with its
// circle. So the word in its usual modern spelling is right too.

/** Takes off every vowel mark and stop sign, and leaves the letters as they are. */
export function stripArabicDiacritics(s: string): string {
  // Composed first, because a hamza that stands on its letter would go with the marks otherwise.
  return s.normalize("NFC").replace(/\p{Mn}/gu, "");
}

const HAMZAH = "\u0621";
const ALIF = "\u0627";
const WAW = "\u0648";
const YAA = "\u064a\u0649";
const VOWELS = "\u064b-\u0650";
const SHADDAH = "\u0651";
const SUKOON = "\u0652";

/** What isn't said or is only there to help a reader: stop signs, the signs of a madd and a sajdah, and spaces. */
const SIGNS = /[\u0653\u06d6-\u06db\u06dd\u06de\u06e2-\u06e4\u06e9-\u06ed\u200c-\u200f\s]/g;
/** A hamza or a small yaa that stands on a stretched line, with its vowels before it. */
const ON_A_LINE = /\u0640([\u064b-\u0651]*)([\u0654\u0655\u06e7])/g;

/** One way to write what has several: every hamza as a hamza by itself. */
function plainly(word: string): string {
  return word
    .normalize("NFC")
    .replace(SIGNS, "")
    .replace(ON_A_LINE, "$2$1")
    .replace(/\u0640/g, "")
    .replace(/[\u0654\u0655]/g, HAMZAH)
    .replace(/[\u0623-\u0626]/g, HAMZAH);
}

const ENDS_IN_YAA = /(?:\u0621|\u0621\u0642\u0635|^\u0644\u062f|^\u062a\u062a\u0631|^\u0637\u063a)\u0627$/;
const ASK = /^[\u0641\u0648]\u0633\u0621\u0644/;

/** A pattern for every way to spell a word of the Qur'an, with its vowels or without them. */
function spellings(word: string, marks: boolean): RegExp {
  // In the mushaf a madd over an alif is only a sign to hold it, and not the hamza that it is today.
  const text = word.normalize("NFD").replace(/\u0653/g, "");
  const units = plainly(text).match(/[^\u064b-\u0652\u0670\u0672\u06dc\u06df-\u06e1][\u064b-\u0652\u0670\u0672\u06dc\u06df-\u06e1]*/g) ?? [];
  const letters = units.map(([letter]) => letter).join("");
  const pattern = units.map((unit, i) => {
    const [letter] = unit;
    const last = i === units.length - 1;
    const smallAlif = /[\u0670\u0672]/.test(unit);
    let is = letter;
    // Without the marks the hamzas don't count either, and people write the letter that carries them, or nothing.
    if (letter === HAMZAH && !marks) is = `[${HAMZAH}${ALIF}${WAW}${YAA}]?`;
    else if (letter === "\u0671") is = ALIF;
    else if (letter === "\u06e5") is = `${WAW}?`;
    else if (letter === "\u06e6" || letter === "\u06e7") is = "\u064a?";
    else if (letter === "\u06e8") is = "\u0646?";
    else if (letter === WAW && smallAlif) is = `[${WAW}${ALIF}]`;
    else if (YAA.includes(letter)) is = smallAlif ? `[${YAA}${ALIF}]` : `[${YAA}]`;
    // رَءَا ends in a yaa today, and خَطَـًۭٔا in its hamza.
    else if (letter === ALIF && last && ENDS_IN_YAA.test(letters)) is = units[i - 1].includes("\u064b") ? `${ALIF}?` : `[${ALIF}\u0649]`;
    else if (letter === "\u062a" && last) is = "[\u062a\u0629]";
    else if (unit.includes("\u06dc")) is = `[${letter}\u0633]`;
    // ٱلَّيْلِ has one laam in the mushaf and two everywhere else.
    if (letter === "\u0644" && unit.includes(SHADDAH) && units[i - 1]?.[0] === "\u0671") is = "\u0644?\u0644";
    // A circle over a letter says that it's silent, and most of those aren't written today.
    if (/[\u06df\u06e0]/.test(unit)) is = `(?:${is})?`;

    const own = [...unit.slice(1)].map((mark) => {
      if (mark === SUKOON || mark === "\u06e1") return `${SUKOON}?`;
      // The shaddah of a letter that the word before runs into.
      if (mark === SHADDAH) return i === 0 ? `${SHADDAH}?` : SHADDAH;
      return new RegExp(`[${VOWELS}]`).test(mark) ? mark : "";
    });
    const said = marks ? own.join("") + (/[\u064b-\u0652\u06e1]/.test(unit.slice(1)) ? "" : `${SUKOON}?`) : "";
    // Letters that are only written today: the alif after the waw of a plural, the second yaa of يُحْىِ, the alif of فَسْـَٔلْ.
    const more = last && letter === WAW ? `${ALIF}?` : last && YAA.includes(letter) && unit.includes("\u0650") ? "\u064a?" : i === 0 && ASK.test(letters) ? `${ALIF}?` : "";
    return is + said + (smallAlif ? `${ALIF}?` : "") + more;
  });
  return new RegExp(`^${pattern.join("")}$`);
}

/** Whether what was typed is the verse's word, in its own spelling or in today's. Its vowels and hamzas have to be right too, unless they don't count. */
export function wordsMatch(typed: string, stored: string, { diacriticInsensitive }: { diacriticInsensitive: boolean } = { diacriticInsensitive: false }): boolean {
  if (typed.trim().normalize("NFC") === stored.trim().normalize("NFC")) return true;
  const right = spellings(stored, !diacriticInsensitive);
  return [`${HAMZAH}\u064e${ALIF}`, ALIF].some((madd) => {
    const plain = plainly(typed.normalize("NFC").replace(/\u0622/g, madd).replace(/\u0649\u0670/g, "\u0649")).replace(/[\u0670-\u0672]/g, ALIF);
    return right.test(diacriticInsensitive ? stripArabicDiacritics(plain) : plain);
  });
}
