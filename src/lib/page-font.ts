// The King Fahd Complex drew this mushaf as 604 fonts, one for each page, with a glyph for every word and
// the tajweed inks inside. They're loaded from the Quran Foundation, never kept here: the fonts say they
// aren't for sale and can't be published without the Complex's permission.

import { INKS, PALETTE_ENTRIES, PAPERS, THEMES, type Ink } from "./inks";
import type { Theme } from "./types";

export const pageFontUrl = (page: number) =>
  `https://verses.quran.foundation/fonts/quran/hafs/v4/colrv1/woff2/p${page}.woff2`;

export const pageFamily = (page: number) => `p${page}`;

/** How the letters are inked: every rule, no rule, all of it pale, or one or two rules and the rest black. */
export type Inking = "full" | "plain" | "pale" | Ink | `${Ink}_${Ink}`;

function colours(theme: Theme, inking: Inking): string {
  const { paper, ink, soft, line, letters } = PAPERS[theme];
  const pale = inking === "pale";
  const rest = pale ? line : ink;
  const own = inking === "full" ? INKS : inking.split("_");
  const inks = INKS.flatMap((name) =>
    PALETTE_ENTRIES[name].map((entry) => `${entry} ${(own as readonly string[]).includes(name) ? letters[name] : rest}`),
  );
  // 10 to 13 draw the verse marker, which is quieter in the second ink and without its two blossoms. 14 is a
  // thin box round what changes when you stop on the word. Nobody who made the font says so anywhere I could
  // find, so it's off.
  return [`0 ${rest}`, ...inks, "10 transparent", "11 transparent", `12 ${paper}`, `13 ${pale ? line : soft}`, "14 transparent"].join(",");
}

/** @font-palette-values blocks, and the rules that pick one by the theme on <html>. */
export function inkingCss(page: number, inking: Inking): string {
  const family = pageFamily(page);
  const word = `.${family}.ink-${inking}`;
  const name = (theme: Theme) => `--${family}-${inking}-${theme}`;
  const papers = THEMES.map(
    (theme) =>
      `@font-palette-values ${name(theme)}{font-family:${family};override-colors:${colours(theme, inking)}}` +
      `[data-theme=${theme}] ${word}{font-palette:${name(theme)}}`,
  );
  return `${papers.join("")}@media print{[data-theme] ${word}{font-palette:${name("vellum")}}}`;
}

export function pageFontCss(page: number): string {
  const family = pageFamily(page);
  return (
    `@font-face{font-family:${family};src:url(${pageFontUrl(page)}) format("woff2");font-display:block}` +
    `.${family}{font-family:${family}}`
  );
}
