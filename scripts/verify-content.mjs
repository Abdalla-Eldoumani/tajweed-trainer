#!/usr/bin/env node
// Checks the quiz questions and the lesson examples against the stored verses.
// Runs offline.

import { readFileSync, readdirSync } from "node:fs";
import { check, finish } from "./lib/checks.mjs";
import { misquoted, namedWords } from "./lib/named-words.mjs";
import { locateWords } from "../src/lib/verse-words.ts";

const data = new URL("../src/data/", import.meta.url);
const json = (path) => JSON.parse(readFileSync(new URL(path, data), "utf8"));

const verses = json("verse-snapshots.json");
const modules = json("content/learning-path.json").modules.map((m) => m.id);
const lessons = readdirSync(new URL("content/", data))
  .filter((f) => f.endsWith(".json") && f !== "surah-index.json" && f !== "learning-path.json")
  .map((f) => [f.replace(".json", ""), json(`content/${f}`)]);

// Questions

const pools = [];
for (const id of modules) {
  const { questions } = await import(new URL(`questions/${id}.ts`, data));
  pools.push([id, questions]);
}
const questions = pools.flatMap(([, pool]) => pool);

const ids = new Set();
const broken = [];
for (const [module, pool] of pools) {
  for (const q of pool) {
    if (ids.has(q.id)) broken.push(`${q.id}: used twice`);
    ids.add(q.id);
    if (q.moduleId !== module) broken.push(`${q.id}: says ${q.moduleId}, but it's in ${module}.ts`);
    if (q.options.length !== 4) broken.push(`${q.id}: ${q.options.length} options`);
    if (q.options.filter((o) => o.id === q.correctOptionId).length !== 1) {
      broken.push(`${q.id}: no single right answer`);
    }
  }
}
check(`${questions.length} questions have an id of their own, four options and one right answer`, broken);

// Quoted verses

const quotes = questions.map((q) => ({
  from: q.id,
  verse: `${q.source.surah}:${q.source.ayah}`,
  text: q.arabicText,
}));
let examples = 0;
for (const [file, lesson] of lessons) {
  for (const e of examplesIn(lesson)) {
    examples++;
    const verse = `${e.surah}:${e.ayah}`;
    quotes.push({ from: `${file} ${verse}`, verse, text: e.arabic });
    quotes.push({ from: `${file} ${verse}, marked word`, verse, text: e.highlight_word });
  }
}

function examplesIn(node) {
  if (Array.isArray(node)) return node.flatMap(examplesIn);
  if (node === null || typeof node !== "object") return [];
  return typeof node.surah === "number" ? [node] : Object.values(node).flatMap(examplesIn);
}

const wrong = new Map();
for (const { from, verse, text } of quotes) {
  if (verses[verse] && locateWords(verses[verse].arabic, text)) continue;
  const key = verses[verse] ? `${verse} doesn't read "${text}"` : `${verse} has no stored text`;
  wrong.set(key, [...(wrong.get(key) ?? []), from]);
}
check(
  `${questions.length} questions and ${examples} lesson examples quote their verse letter for letter, vowels included`,
  [...wrong].map(([key, from]) => `${key} (${from.length > 1 ? `${from.length} times, first in ` : ""}${from[0]})`),
);

// prefetch-tajweed-snapshots.mjs --check also does the ones whose verse isn't stored.
const readable = (await namedWords()).filter((word) => word.verses.every((verse) => verses[verse]));
check(
  `${readable.length} words with a stored verse beside them are in that verse, vowels included`,
  misquoted(readable, (verse) => verses[verse].arabic),
);

check(
  "The opening basmala is the stored text of 1:1",
  json("basmala.json").text === verses["1:1"].arabic ? [] : ["basmala.json differs"],
);

// What each lesson entry was compared with

const { entries } = json("content-review.json");
const lessonEntries = lessons.flatMap(([file, lesson]) => [
  file,
  ...Object.values(lesson)
    .filter(Array.isArray)
    .flat()
    .filter((item) => item?.id)
    .map((item) => `${file}/${item.id}`),
]);
const compared = Object.entries(entries).filter(([, entry]) => entry);
const books = (entry) => [entry.book].flat().filter((book) => typeof book === "string" && book.trim());
check("Every lesson entry has a line in content-review.json", [
  ...lessonEntries.filter((id) => !(id in entries)).map((id) => `${id}: no line`),
  ...Object.keys(entries).filter((id) => !lessonEntries.includes(id)).map((id) => `${id}: no such entry`),
  ...compared
    .filter(([, entry]) => books(entry).length === 0 || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date))
    .map(([id]) => `${id}: needs a book and a date`),
]);
console.log(`  ${compared.length} of ${lessonEntries.length} compared with a book`);

// Answer lengths

const longest = (pool, lang) =>
  pool.filter((q) => {
    const length = (o) => o.label[lang].length;
    const right = q.options.find((o) => o.id === q.correctOptionId);
    return q.options.every((o) => o === right || length(o) < length(right));
  }).length;
const share = (pool, lang) => Math.round((100 * longest(pool, lang)) / pool.length);

console.log("\nHow often the right answer is the longest one (English, Arabic). Above 40% it gives itself away.");
for (const [module, pool] of [...pools, ["all", questions]]) {
  const en = share(pool, "en");
  const ar = share(pool, "ar");
  console.log(`  ${module.padEnd(18)} ${en}%  ${ar}%${Math.max(en, ar) > 40 ? "  WARN" : ""}`);
}

finish();
