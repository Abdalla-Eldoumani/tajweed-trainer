import { readFileSync, readdirSync } from "node:fs";

// The words that have their verse beside them: "قَالَ (2:30)" in a sentence, or a word in a table
// next to its ref.

const data = new URL("../../src/data/", import.meta.url);

const MARK = /[\u064b-\u065f\u0670\u06d6-\u06ed]/g;
const LETTER = /[\u0621-\u064a\u0671-\u06d3]/g;
const ARABIC = "[\\u0621-\\u065f\\u0670-\\u06d3\\u06d6-\\u06ed\\u200c]+";
const IN_SENTENCE = new RegExp(`((?:${ARABIC} )*${ARABIC}) \\(([^()]*[\\d\\u0660-\\u0669]+:[^()]*)\\)`, "g");

const count = (word, kind) => word.match(kind)?.length ?? 0;
// Quran words are written with all their vowels, and the Arabic around them with one here and there.
const isQuoted = (word) => count(word, MARK) * 2 >= count(word, LETTER);
const western = (text) => text.replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));

// "36:1-2" is one place with two verses, "10:51, 10:91" is two places.
function places(text) {
  return Array.from(western(text).matchAll(/(\d+):(\d+)(?:-(\d+))?/g), ([, surah, first, last]) =>
    Array.from({ length: (last ?? first) - first + 1 }, (_, i) => `${surah}:${+first + i}`),
  );
}

function inSentence(text) {
  return Array.from(text.matchAll(IN_SENTENCE)).flatMap(([, words, refs]) => {
    const all = words.split(" ");
    const quote = all.slice(all.findLastIndex((word) => !isQuoted(word)) + 1).join(" ");
    return quote ? places(refs).map((verses) => ({ text: quote, verses })) : [];
  });
}

function inTable(row) {
  const pairs = [];
  if (row.ref) pairs.push([row.example, row.ref]);
  if (row.example_surah) pairs.push([row.example_arabic, `${row.example_surah}:${row.example_ayah}`]);
  row.refs?.forEach((ref, i) => pairs.push([row.examples[i], ref]));
  row.example_refs?.forEach((ref, i) => pairs.push([row.example_words[i], ref]));
  return pairs.map(([text, ref]) => ({ text, verses: places(ref)[0] }));
}

function within(node) {
  if (typeof node === "string") return inSentence(node);
  if (node === null || typeof node !== "object") return [];
  return [...(Array.isArray(node) ? [] : inTable(node)), ...Object.values(node).flatMap(within)];
}

/** Every such word in the lessons and the questions: { text, verses: ["2:30"], from }. */
export async function namedWords() {
  const out = [];
  for (const file of readdirSync(new URL("content/", data))) {
    if (!file.endsWith(".json")) continue;
    const lesson = JSON.parse(readFileSync(new URL(`content/${file}`, data), "utf8"));
    out.push(...within(lesson).map((word) => ({ ...word, from: file })));
  }
  for (const file of readdirSync(new URL("questions/", data))) {
    const { questions } = await import(new URL(`questions/${file}`, data));
    for (const { id, prompt, options, explanation } of questions) {
      out.push(...within([prompt, options, explanation]).map((word) => ({ ...word, from: id })));
    }
  }
  return out;
}

const withoutPauses = (text) => text.replace(/\u200c?[\u06d6-\u06db]/g, "");

/** What's wrong with these words, where `textOf` gives the text of a verse. A word may leave out a pause sign, or a waw joined to it. */
export function misquoted(words, textOf) {
  return words
    .filter(({ text, verses }) => {
      const verse = ` ${withoutPauses(verses.map(textOf).join(" "))} `;
      const quote = withoutPauses(text ?? "");
      return !quote || ![" ", " \u0648\u064e"].some((before) => verse.includes(`${before}${quote} `));
    })
    .map(({ text, verses, from }) => `${verses.join(" and ")} doesn't read "${text}" (${from})`);
}
