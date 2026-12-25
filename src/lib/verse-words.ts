// No imports here, so scripts/verify-content.mjs can load this file directly.

// A quote may leave off a waw joined to its first word, and the pause mark after
// its last. Everything else has to be the verse, character for character.
const WORD_START = /(^|\s)(\u0648\u064e)?$/;
const WORD_END = /^(\u200c?[\u06d6-\u06dc])?(\s|$)/;

/** Positions of the quote's first and last word in the verse, or null when the verse doesn't have it. */
export function locateWords(verse: string, quote: string): { first: number; last: number } | null {
  if (!quote) return null;
  for (let at = verse.indexOf(quote); at !== -1; at = verse.indexOf(quote, at + 1)) {
    const before = verse.slice(0, at);
    if (!WORD_START.test(before) || !WORD_END.test(verse.slice(at + quote.length))) continue;
    const first = before.split(" ").length - 1;
    return { first, last: first + quote.split(" ").length - 1 };
  }
  return null;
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

  let spoken = 0;
  return words.map((word) => {
    const silent = word.startsWith("<span") || SIGN.test(word.replace(/<[^>]*>/g, ""));
    return { html: word, spoken: silent ? null : spoken++ };
  });
}

/** The markup with the words from `first` to `last` wrapped in one <mark>. */
export function markWords(html: string, first: number, last: number): string {
  return splitWords(html)
    .map((word, i) => (i === first ? "<mark>" : "") + word.html + (i === last ? "</mark>" : ""))
    .join(" ");
}
