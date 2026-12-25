#!/usr/bin/env node
// Checks the colours of the recitation rules in globals.css against src/lib/tajweed-colors.ts.

import { readFileSync } from "node:fs";
import { check, contrast, DARK_THEMES, finish, THEMES, themeVariables } from "./lib/checks.mjs";

const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");
const css = read("app/globals.css");

const published = Object.fromEntries(
  Array.from(read("lib/tajweed-colors.ts").matchAll(/cssClass: "(\w+)".*hex: "(#\w{6})"/g), (m) => [m[1], m[2]]),
);
const rules = Object.keys(published);
const themes = Object.fromEntries(THEMES.map((theme) => [theme, themeVariables(css, theme)]));
const shade = (theme, rule) => themes[theme][`tajweed-${rule}`];

const inVerses = new Set(
  Array.from(read("data/verse-snapshots.json").matchAll(/<tajweed class=\W*(\w+)/g), (m) => m[1]),
);
check(
  `the ${inVerses.size} classes in the stored verses all have a name`,
  [...inVerses].filter((rule) => !published[rule]),
);

check(
  `${rules.length} rules have a colour in all ${THEMES.length} themes, and no colour is left without a rule`,
  THEMES.flatMap((theme) => {
    const coloured = Object.keys(themes[theme]).filter((v) => v.startsWith("tajweed-")).map((v) => v.slice(8));
    return [
      ...rules.filter((rule) => !coloured.includes(rule)).map((rule) => `${theme} has no ${rule}`),
      ...coloured.filter((rule) => !rules.includes(rule)).map((rule) => `${theme} has ${rule}`),
    ];
  }),
);

check(
  "each class takes its own colour",
  rules.filter((rule) => !css.includes(`\n.${rule} { color: var(--tajweed-${rule}); }`)),
);

check(
  "the white theme uses the published colours",
  rules
    .filter((rule) => shade("vellum", rule) !== published[rule])
    .map((rule) => `${rule} is ${shade("vellum", rule)}, published as ${published[rule]}`),
);

check(
  "on the dark themes every rule has at least 3:1 contrast",
  DARK_THEMES.flatMap((theme) =>
    rules
      .filter((rule) => shade(theme, rule))
      .map((rule) => [
        rule,
        Math.min(contrast(shade(theme, rule), themes[theme].bg), contrast(shade(theme, rule), themes[theme]["bg-card"])),
      ])
      .filter(([, ratio]) => ratio < 3)
      .map(([rule, ratio]) => `${theme} ${rule} ${ratio.toFixed(2)}:1`),
  ),
);

check(
  "two rules share a colour only where the published ones do",
  THEMES.flatMap((theme) =>
    rules.flatMap((a, i) =>
      rules
        .slice(i + 1)
        .filter((b) => shade(theme, a) === shade(theme, b) && published[a] !== published[b])
        .map((b) => `${theme}: ${a} and ${b}`),
    ),
  ),
);

finish();
