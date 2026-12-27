// No imports here, so scripts/verify-content.mjs can load this file directly.

// A quote may leave off a waw joined to its first word, and the pause mark after
// its last. Everything else has to be the verse, character for character.
const WORD_START = /(^|\s)(\u0648\u064e)?$/;
const WORD_END = /^(\u200c?[\u06d6-\u06dc])?(\s|$)/;

// The reciters' timings count each of these pairs as one word: 2:181, 8:6 and 13:37, and 37:130.
const PAIRS = /(بَعْدَ|إِلْ) (?=(?:مَا|يَاسِينَ)(?: |$))/g;

const countWords = (text: string) => text.replace(PAIRS, "$1").split(" ").length;

/** Positions of the quote's first and last word in the verse, or null when the verse doesn't have it. */
export function locateWords(verse: string, quote: string): { first: number; last: number } | null {
  if (!quote) return null;
  for (let at = verse.indexOf(quote); at !== -1; at = verse.indexOf(quote, at + 1)) {
    const before = verse.slice(0, at);
    if (!WORD_START.test(before) || !WORD_END.test(verse.slice(at + quote.length))) continue;
    const first = countWords(before) - 1;
    return { first, last: first + countWords(quote) - 1 };
  }
  return null;
}

/** Where in its verse the word sits that a lesson example is about. */
export function markedWords(verse: string, example: { arabic: string; highlight_word: string }) {
  const phrase = locateWords(verse, example.arabic);
  const word = locateWords(example.arabic, example.highlight_word);
  return phrase && word && { first: phrase.first + word.first, last: phrase.first + word.last };
}

export interface MarkupWord {
  html: string;
  /** Place among the words a reciter says, or null for the verse number and the quarter and prostration signs. */
  spoken: number | null;
}

const SIGN = /^[\u06de\u06e9]$/;

/** The coloured markup of a verse, cut into words. */
export function splitWords(html: string): MarkupWord[] {
  const words = [""];
  const open: string[] = [];
  for (const part of html.trim().split(/(<[^>]*>|\s+)/)) {
    if (/^\s/.test(part)) {
      // One colour often covers the end of a word and the start of the next, so
      // close it before the space and open it again after.
      words[words.length - 1] += "</tajweed>".repeat(open.length);
      words.push(open.join(""));
      continue;
    }
    if (part.startsWith("<tajweed")) open.push(part);
    else if (part === "</tajweed>") open.pop();
    words[words.length - 1] += part;
  }

  const bare = (word: string) => word.replace(/<[^>]*>/g, "");
  let spoken = 0;
  const out: MarkupWord[] = [];
  for (const word of words) {
    const before = out.at(-1);
    if (before && countWords(`${bare(before.html)} ${bare(word)}`) === 1) {
      before.html += ` ${word}`;
      continue;
    }
    const silent = word.startsWith("<span") || SIGN.test(bare(word));
    out.push({ html: word, spoken: silent ? null : spoken++ });
  }
  return out;
}

/** The words a reciter says. The mushaf's fonts have one glyph for each of them. */
export function spokenWords(html: string): { html: string; text: string }[] {
  return splitWords(html).flatMap(({ html, spoken }) => (spoken === null ? [] : [{ html, text: html.replace(/<[^>]*>/g, "") }]));
}

/** Where the part starts that has to stay on one line: the last word, any sign after it, and the verse number. */
export function tailStart(words: MarkupWord[]): number {
  return words.findLastIndex((w) => w.spoken !== null);
}

/** The verse's markup, laid out so its number can't start a line alone, with the `mark` words in one <mark>. */
export function verseMarkup(html: string, mark?: { first: number; last: number } | null): string {
  const words = splitWords(html);
  const out = words.map((w, i) => (i === mark?.first ? "<mark>" : "") + w.html + (i === mark?.last ? "</mark>" : ""));
  let tail = tailStart(words);
  if (tail < 0 || tail === words.length - 1) return out.join(" ");
  // A mark that runs into the last word has to open inside the same line.
  if (mark && mark.last >= tail) tail = Math.min(tail, mark.first);
  return [...out.slice(0, tail), `<span class="verse-tail">${out.slice(tail).join(" ")}</span>`].join(" ");
}
