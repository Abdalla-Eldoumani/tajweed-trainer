#!/usr/bin/env node
// Checks that the five themes in globals.css are complete and can be read.

import { readFileSync } from "node:fs";
import { check, contrast, finish, THEMES, themeVariables } from "./lib/checks.mjs";

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const themes = THEMES.map((theme) => [theme, themeVariables(css, theme)]);

const names = [...new Set(themes.flatMap(([, vars]) => Object.keys(vars)))];
check(
  `${THEMES.length} themes set the same ${names.length} variables`,
  themes.flatMap(([theme, vars]) => names.filter((name) => !vars[name]).map((name) => `${theme} has no --${name}`)),
);

// Tailwind needs bare channels to mix in an alpha, so two colours are written twice.
check(
  "the channels match the colours they repeat",
  themes.flatMap(([theme, vars]) =>
    ["bg-subtle", "gold"]
      .filter((name) => {
        const channels = [1, 3, 5].map((i) => parseInt(vars[name].slice(i, i + 2), 16)).join(" ");
        return vars[`${name}-rgb`] !== channels;
      })
      .map((name) => `${theme} --${name}-rgb`),
  ),
);

check(
  "text has at least 4.5:1 contrast on every ground",
  themes.flatMap(([theme, vars]) =>
    ["text", "text-muted"].flatMap((ink) =>
      ["bg", "bg-card", "bg-subtle"]
        .map((ground) => [ground, contrast(vars[ink], vars[ground])])
        .filter(([, ratio]) => ratio < 4.5)
        .map(([ground, ratio]) => `${theme} --${ink} on --${ground} ${ratio.toFixed(2)}:1`),
    ),
  ),
);

finish();
