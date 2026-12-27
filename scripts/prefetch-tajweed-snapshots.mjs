#!/usr/bin/env node
// Copies every verse that a lesson or a quiz question quotes a word of from api.quran.com into
// src/data/verse-snapshots.json, so they can be read offline. Nothing else writes that file.
//
//   node scripts/prefetch-tajweed-snapshots.mjs           fetch the ones that are missing or changed
//   node scripts/prefetch-tajweed-snapshots.mjs --check   compare the stored ones and write nothing

import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { colourVerse, verseText } from "../src/lib/coloured-verse.ts";
import { check, finish } from "./lib/checks.mjs";
import { misquoted, namedWords } from "./lib/named-words.mjs";

const data = new URL("../src/data/", import.meta.url);
const read = (path) => readFileSync(new URL(path, data), "utf8");
const stored = JSON.parse(read("verse-snapshots.json"));

function byVerse(a, b) {
  const [surahA, ayahA] = a.split(":").map(Number);
  const [surahB, ayahB] = b.split(":").map(Number);
  return surahA - surahB || ayahA - ayahB;
}

async function fetchVerses(keys) {
  const verses = {};
  for (const surah of new Set(keys.map((key) => key.split(":")[0]))) {
    const url = `https://api.quran.com/api/v4/verses/by_chapter/${surah}?words=false&fields=text_uthmani,text_uthmani_tajweed&per_page=286`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`surah ${surah}: ${response.status} from api.quran.com`);
    for (const verse of (await response.json()).verses) verses[verse.verse_key] = verse;
  }
  return verses;
}

if (process.argv.includes("--check")) {
  const keys = Object.keys(stored);
  const named = await namedWords();
  const verses = await fetchVerses([...keys, ...named.flatMap((word) => word.verses)]);
  const same = (key) => {
    const { text_uthmani, text_uthmani_tajweed } = verses[key];
    return (
      stored[key].arabic === verseText(text_uthmani) &&
      stored[key].tajweedHtml === colourVerse(text_uthmani, text_uthmani_tajweed)
    );
  };
  check(`${keys.length} stored verses match api.quran.com letter for letter`, keys.filter((key) => !same(key)));
  check(
    `${named.length} words with a verse beside them are in that verse, vowels included`,
    misquoted(named, (verse) => verseText(verses[verse].text_uthmani)),
  );
  finish();
} else {
  const quoted = new Set([...Object.keys(stored), ...(await namedWords()).flatMap(({ verses }) => verses)]);
  const collect = (node) => {
    if (node === null || typeof node !== "object") return;
    if (typeof node.surah === "number" && typeof node.ayah === "number") quoted.add(`${node.surah}:${node.ayah}`);
    Object.values(node).forEach(collect);
  };
  for (const file of readdirSync(new URL("content/", data))) {
    if (file.endsWith(".json")) collect(JSON.parse(read(`content/${file}`)));
  }
  for (const file of readdirSync(new URL("questions/", data))) {
    for (const [, surah, ayah] of read(`questions/${file}`).matchAll(/source: \{ surah: (\d+), ayah: (\d+)/g)) {
      quoted.add(`${surah}:${ayah}`);
    }
  }

  const verses = await fetchVerses([...quoted]);
  let changed = 0;
  for (const key of quoted) {
    const { text_uthmani, text_uthmani_tajweed } = verses[key];
    const arabic = verseText(text_uthmani);
    const tajweedHtml = colourVerse(text_uthmani, text_uthmani_tajweed);
    if (stored[key]?.arabic === arabic && stored[key].tajweedHtml === tajweedHtml) continue;
    stored[key] = {
      tajweedHtml,
      arabic,
      fetchedAt: new Date().toISOString(),
      source: "api.quran.com/api/v4 text_uthmani, text_uthmani_tajweed",
    };
    changed++;
  }
  const sorted = Object.fromEntries(Object.entries(stored).sort(([a], [b]) => byVerse(a, b)));
  writeFileSync(new URL("verse-snapshots.json", data), `${JSON.stringify(sorted, null, 2)}\n`);
  console.log(`${quoted.size} verses stored, ${changed} of them new or changed`);
}
