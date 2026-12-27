#!/usr/bin/env node
// Checks that the text and every ink can be read on each of the five papers, that no two inks look alike, and that
// a colour is only ever written down in src/lib/inks.ts, where each one stands for a rule.

import { readdirSync, readFileSync } from "node:fs";
import { INKS, PAPERS, THEMES } from "../src/lib/inks.ts";
import { ruleFor } from "../src/lib/rules.ts";
import { check, contrast, difference, finish } from "./lib/checks.mjs";

const SRC = new URL("../src/", import.meta.url);
const read = (path) => readFileSync(new URL(path, SRC), "utf8");
const everywhere = (test) => THEMES.flatMap((theme) => test(PAPERS[theme], theme));

const tooPale = (least, colours) =>
  everywhere((paper, theme) =>
    colours(paper).flatMap(([name, colour, ground]) => {
      const ratio = contrast(colour, ground);
      return ratio < least ? [`${theme} ${name} ${ratio.toFixed(2)}:1`] : [];
    }),
  );

check(
  "text has at least 4.5:1 contrast on the paper and behind a lit word",
  tooPale(4.5, ({ ink, soft, paper, wash }) => [["ink", ink, paper], ["ink on wash", ink, wash], ["soft", soft, paper], ["soft on wash", soft, wash]]),
);
check(
  "the letters have at least 3:1 in every ink",
  tooPale(3, ({ letters, paper }) => INKS.map((ink) => [ink, letters[ink], paper])),
);
check(
  "the small words under them have at least 4.5:1",
  tooPale(4.5, ({ notes, paper }) => INKS.map((ink) => [ink, notes[ink], paper])),
);

const ALIKE = 25;
check(
  "no two inks look alike on the same paper",
  everywhere(({ letters }, theme) =>
    INKS.flatMap((a, i) =>
      INKS.slice(i + 1)
        .map((b) => [b, difference(letters[a], letters[b])])
        .filter(([, apart]) => apart < ALIKE)
        .map(([b, apart]) => `${theme} ${a} and ${b} are ${apart.toFixed(0)} apart`),
    ),
  ),
);

// The picture of a juz is on white whatever the paper is, and an installed app wants its colour before the page is there.
const MAY = new Set(["lib/inks.ts", "lib/certificate.ts", "app/manifest.ts"]);
const COLOUR = /#(?:[\da-f]{6}|[\da-f]{3})\b(?!\d)|\b(?:rgba?|hsla?|oklch)\((?!0 0 0)/gi;
const files = readdirSync(SRC, { recursive: true }).filter((path) => /\.(tsx?|css)$/.test(path) && !/\.test\./.test(path) && !path.startsWith("data"));
check(
  "a colour is only written in src/lib/inks.ts",
  files
    .filter((path) => !MAY.has(path))
    .flatMap((path) => (read(path).replace(/\/\/.*|\/\*[^]*?\*\//g, "").match(COLOUR) ?? []).map((colour) => `${path} has ${colour}`)),
);

const inVerses = new Set(Array.from(read("data/verse-snapshots.json").matchAll(/<tajweed class=\W*(\w+)/g), (m) => m[1]));
check(
  `the ${inVerses.size} rules named in the stored verses all have an ink`,
  [...inVerses].filter((id) => !ruleFor(id)),
);

finish();
