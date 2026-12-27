// No imports here, so the scripts can load this file directly.

// api.quran.com sends a verse twice: text_uthmani, spelt letter for letter like the King Fahd
// mushaf, and text_uthmani_tajweed, which has the colours but drops a letter in some 450 words
// (the long alif of al-akhirah, the yaa seat of atakum). So the letters come from the first one and
// only the colours from the second.

interface Mark {
  char: string;
  // Which of the markup's tags the character sits in, or -1.
  tag: number;
}

// The small signs that say stop, and the small seen of the saktah.
const SPACED_SIGN = /[ \u00a0]+(?=[\u06d6-\u06dc])/g;

/**
 * text_uthmani as the page shows it. A pause sign joins the word it sits on. A tanween before baa
 * has one vowel and the small meem, the way the mushaf and the coloured text have it.
 */
export function verseText(plain: string): string {
  return plain
    .replace(/[\u200c\u200f]/g, "")
    .replace(SPACED_SIGN, "")
    .replace(/(?=[\u06d6-\u06db])/g, "\u200c")
    .replace(/[\u064b-\u064d](?=[\u06e2\u06ed])/g, (tanween) => String.fromCharCode(tanween.charCodeAt(0) + 3))
    .replace(/\s+/g, " ")
    .trim();
}

function readMarkup(markup: string): { marks: Mark[]; rules: string[]; number: string } {
  const number = markup.match(/<span class="?end"?>.*?<\/span>/)?.[0] ?? "";
  const marks: Mark[] = [];
  const rules: string[] = [];
  const open: number[] = [];
  for (const [part, rule] of markup.replace(number, "").matchAll(/<tajweed class="?(\w+)"?>|<[^>]*>|[^<>]/g)) {
    if (rule) open.push(rules.push(rule) - 1);
    else if (part.startsWith("<")) open.pop();
    else if (part !== "\u200c") marks.push({ char: part, tag: open.at(-1) ?? -1 });
  }
  while (marks.at(-1)?.char === " ") marks.pop();
  return { marks, rules, number };
}

// Characters the two texts use for the same thing: the small alif, the circle over a silent
// letter, a yaa or a hamzah and what it sits on.
const SAME = ["\u0670\u0672", "\u0652\u06df\u06e0", "\u0649\u066e\u0640\u0626", "\u0623\u0654\u0655\u0626"];

function distance(a: string, b: string): number {
  if (a === b) return 0;
  return SAME.some((set) => set.includes(a) && set.includes(b)) ? 0.5 : 3;
}

/** The tag for each character of `text`, from the closest match between the two spellings of a word. */
function align(text: string[], marks: Mark[]): number[] {
  const cost = Array.from({ length: text.length + 1 }, (_, i) =>
    Array.from({ length: marks.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= text.length; i++) {
    for (let j = 1; j <= marks.length; j++) {
      cost[i][j] = Math.min(
        cost[i - 1][j - 1] + distance(text[i - 1], marks[j - 1].char),
        cost[i - 1][j] + 1,
        cost[i][j - 1] + 1,
      );
    }
  }
  const tags: (number | null)[] = text.map(() => null);
  const spare: Mark[] = [];
  let i = text.length;
  let j = marks.length;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && cost[i][j] === cost[i - 1][j - 1] + distance(text[i - 1], marks[j - 1].char)) {
      tags[--i] = marks[--j].tag;
    } else if (j > 0 && cost[i][j] === cost[i][j - 1] + 1) {
      spare.push(marks[--j]);
    } else {
      i--;
    }
  }
  // Left over: a vowel the two texts put in another order, or a letter only one of them has.
  return tags.map((tag, k) => {
    if (tag !== null) return tag;
    const moved = spare.findIndex((mark) => mark.char === text[k]);
    if (moved !== -1) return spare.splice(moved, 1)[0].tag;
    return tags[k - 1] === tags[k + 1] ? (tags[k - 1] ?? -1) : -1;
  });
}

// Two letters in the Quran where the markup names the wrong rule.
function ruleOf(rule: string, letters: string): string | null {
  // 75:27: Hafs pauses after مَنْ, so its noon isn't merged into the raa.
  if (rule.startsWith("idgham") && letters.includes("\u06dc")) return null;
  // 17:7: the small waw has a hamzah after it, so it isn't a natural madd.
  if (rule === "madda_normal" && letters.includes("\u0653")) return "madda_obligatory";
  return rule;
}

const HIDES_NOON = "\u062a\u062b\u062c\u062f\u0630\u0632\u0633\u0634\u0635\u0636\u0637\u0638\u0641\u0642\u0643";
const HAMZAH = /[\u0621\u0623-\u0626\u0654\u0655]/;
const isMark = (char: string) => /[\u064b-\u065f\u0670]/.test(char);

// 78 places have no colour in the markup: a hidden noon in nine words, and a long madd in 11 words
// and at the end of 58 verses. The letters say which rule it is.
function fillGaps(tagged: Mark[], rules: string[]): void {
  const colour = (from: number, to: number, rule: string) => {
    if (tagged.slice(from, to + 1).some(({ tag }) => tag !== -1)) return;
    const tag = rules.push(rule) - 1;
    for (let i = from; i <= to; i++) tagged[i].tag = tag;
  };
  const charAt = (i: number) => tagged[i]?.char ?? " ";
  tagged.forEach(({ char }, i) => {
    if (char === "\u0646" && HIDES_NOON.includes(charAt(i + 1))) colour(i, i, "ikhafa");
    if (char !== "\u0653") return;
    let letter = i;
    while (isMark(charAt(letter))) letter--;
    // An alif with the small circle isn't said, so the word ends before it.
    const next = charAt(i + 2) === "\u06df" ? " " : charAt(i + 1);
    colour(letter, i, next === " " || HAMZAH.test(next) ? "madda_obligatory" : "madda_necessary");
  });
}

/** The verse as text_uthmani spells it, with the colours of text_uthmani_tajweed. */
export function colourVerse(plain: string, markup: string): string {
  const text = verseText(plain);
  const { marks, rules, number } = readMarkup(markup);

  const words = text.split(" ").map((word) => [...word]);
  const spaces = marks.filter((mark) => mark.char === " ");
  let tagged: Mark[];
  if (spaces.length === words.length - 1) {
    tagged = [];
    let from = 0;
    words.forEach((word, i) => {
      let to = marks.findIndex((mark, at) => at >= from && mark.char === " ");
      if (to === -1) to = marks.length;
      if (i > 0) tagged.push(spaces[i - 1]);
      const tags = align(word, marks.slice(from, to));
      word.forEach((char, k) => tagged.push({ char, tag: tags[k] }));
      from = to + 1;
    });
  } else {
    // 2:181 and 13:37, where the coloured text joins two words.
    const whole = [...text];
    const tags = align(whole, marks);
    tagged = whole.map((char, k) => ({ char, tag: tags[k] }));
  }

  fillGaps(tagged, rules);

  let out = "";
  for (let i = 0; i < tagged.length; ) {
    const { tag } = tagged[i];
    let letters = "";
    for (; i < tagged.length && tagged[i].tag === tag; i++) letters += tagged[i].char;
    const rule = tag === -1 ? null : ruleOf(rules[tag], letters);
    out += rule ? `<tajweed class=${rule}>${letters}</tajweed>` : letters;
  }
  return number ? `${out} ${number}` : out;
}
