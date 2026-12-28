// The papers and the inks. A colour on this site always stands for a rule of recitation, so a paper has
// no accent of its own. scripts/verify-themes.mjs checks that every ink can be read on every paper.

import type { Theme } from "./types";

export const INKS = ["silent", "hold2", "hold246", "hold45", "hold6", "nose", "heavy", "bounce"] as const;
export type Ink = (typeof INKS)[number];

/** Which entries of the page fonts' own palette are printed in an ink. */
export const PALETTE_ENTRIES: Record<Ink, number[]> = {
  silent: [1, 2, 15],
  hold6: [3],
  hold246: [4],
  hold2: [5],
  nose: [6],
  heavy: [7],
  bounce: [8],
  hold45: [9],
};

export interface Paper {
  dark: boolean;
  paper: string;
  /** Behind the word being recited and the row under the pointer. */
  wash: string;
  ink: string;
  /** Second-rank text. */
  soft: string;
  line: string;
  /** On every paper the longest hold is the deepest red, because the key says so. */
  letters: Record<Ink, string>;
  /** The same inks a little darker, for the small words under the letters. Thin strokes look paler. */
  notes: Record<Ink, string>;
}

// `mihrab` is the stored name of a green theme that black took the place of.
export const PAPERS: Record<Theme, Paper> = {
  vellum: {
    dark: false,
    paper: "#FFFFFF",
    wash: "#EFEFEF",
    ink: "#111111",
    soft: "#4F4F4F",
    line: "#D0D0D0",
    letters: { silent: "#929292", hold2: "#AD7D00", hold246: "#EC6A00", hold45: "#E3001B", hold6: "#970A25", nose: "#0B8A2A", heavy: "#2B3AC6", bounce: "#1593E0" },
    notes: { silent: "#6B6B6B", hold2: "#805C00", hold246: "#B34E00", hold45: "#C80018", hold6: "#8E0A22", nose: "#08701F", heavy: "#2B3AC6", bounce: "#0A6FB0" },
  },
  pearl: {
    dark: false,
    paper: "#E9EBED",
    wash: "#DADDE0",
    ink: "#15181B",
    soft: "#484D53",
    line: "#BEC3C8",
    letters: { silent: "#848689", hold2: "#9A6F00", hold246: "#D85E00", hold45: "#D30019", hold6: "#8A0A22", nose: "#0A7D26", heavy: "#2836BB", bounce: "#0C82CB" },
    notes: { silent: "#62656A", hold2: "#725200", hold246: "#A04600", hold45: "#B90016", hold6: "#840A20", nose: "#07661C", heavy: "#2836BB", bounce: "#09639E" },
  },
  sepia: {
    dark: false,
    paper: "#F1E6CF",
    wash: "#E4D7BA",
    ink: "#2A2015",
    soft: "#574A38",
    line: "#CDBE9E",
    letters: { silent: "#8B8272", hold2: "#986C00", hold246: "#D65A00", hold45: "#D0001B", hold6: "#7F0A20", nose: "#14792A", heavy: "#2C35AC", bounce: "#0F7FC2" },
    notes: { silent: "#6A6253", hold2: "#6F4F00", hold246: "#9C4300", hold45: "#B50017", hold6: "#7F0A20", nose: "#0F6220", heavy: "#2C35AC", bounce: "#0B6098" },
  },
  night: {
    dark: true,
    paper: "#17181B",
    wash: "#2A2C31",
    ink: "#E8E5DE",
    soft: "#ACAAA5",
    line: "#3B3D43",
    letters: { silent: "#7F8187", hold2: "#D9A520", hold246: "#FF8A2B", hold45: "#FF7B78", hold6: "#E5203A", nose: "#3FBF5A", heavy: "#8C97FF", bounce: "#4FC0FF" },
    notes: { silent: "#9A9CA3", hold2: "#D9A520", hold246: "#FF8A2B", hold45: "#FF8583", hold6: "#F43F55", nose: "#4CC867", heavy: "#9BA5FF", bounce: "#4FC0FF" },
  },
  mihrab: {
    dark: true,
    paper: "#000000",
    wash: "#1D1D1C",
    ink: "#C9C5BC",
    soft: "#95928B",
    line: "#2E2D2B",
    letters: { silent: "#6E6E6C", hold2: "#C08F12", hold246: "#EE7A1C", hold45: "#F07470", hold6: "#D01A34", nose: "#33A84C", heavy: "#7D88F2", bounce: "#3EA9EA" },
    notes: { silent: "#8C8C89", hold2: "#C08F12", hold246: "#EE7A1C", hold45: "#F27C78", hold6: "#E8384E", nose: "#3BB357", heavy: "#8B95F6", bounce: "#3EA9EA" },
  },
};

export const THEMES = Object.keys(PAPERS) as Theme[];

function variables(theme: Theme): string {
  const p = PAPERS[theme];
  const inks = INKS.map((ink) => `--letter-${ink}:${p.letters[ink]};--note-${ink}:${p.notes[ink]}`).join(";");
  return `{color-scheme:${p.dark ? "dark" : "light"};--paper:${p.paper};--wash:${p.wash};--ink:${p.ink};--soft:${p.soft};--line:${p.line};${inks}}`;
}

/** The variables the stylesheet uses, one block for each paper. What comes out of a printer is white. */
export function papersCss(): string {
  const papers = THEMES.map((theme) => `${theme === "vellum" ? ":root," : ""}[data-theme=${theme}]${variables(theme)}`);
  return `${papers.join("")}@media print{[data-theme]${variables("vellum")}}`;
}
