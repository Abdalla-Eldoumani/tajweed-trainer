import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ayahCountForSurah, TOTAL_MUSHAF_PAGES } from "./navigation";
import { parsePage } from "./glyphs";
import { flow, setPage, type PageWord } from "./mushaf-page";
import { PAGE_STARTS } from "./page-starts";

const pages = readFileSync("src/data/mushaf-glyphs.jsonl", "utf8")
  .trimEnd()
  .split("\n")
  .map((line) => parsePage(JSON.parse(line)));

const wordsOf = (page: number) => setPage(pages[page - 1], {}).lines.flatMap((line) => (line.kind === "words" ? line.words : []));

describe("the glyphs of the mushaf", () => {
  it("have all 604 pages and every verse once, in order", () => {
    expect(pages).toHaveLength(TOTAL_MUSHAF_PAGES);
    const keys = pages.flatMap(({ verses }) => verses.map(({ key }) => key));
    const wanted = Array.from({ length: 114 }, (_, i) => i + 1).flatMap((surah) =>
      Array.from({ length: ayahCountForSurah(surah) }, (_, i) => `${surah}:${i + 1}`),
    );
    expect(keys).toEqual(wanted);
  });

  it("start each page where the table of pages says", () => {
    expect(pages.map(({ verses }) => verses[0].key)).toEqual(PAGE_STARTS.map(([surah, ayah]) => `${surah}:${ayah}`));
  });

  it("have 15 lines on a page, and 8 on the two opening pages", () => {
    pages.forEach(({ lines, words }, i) => {
      expect(lines).toHaveLength(i < 2 ? 8 : 15);
      expect(lines.reduce((sum, count) => sum + count, 0)).toBe(words.length);
    });
  });
});

describe("setPage", () => {
  it("fills the width of the page with every line that isn't short", () => {
    for (const page of pages) {
      const { lines, full } = setPage(page, {});
      for (const line of lines) {
        if (line.kind !== "words") continue;
        const width = line.words.reduce((sum, { glyph }) => sum + glyph.width, 0) + line.space * (line.words.length - 1);
        expect(width).toBeLessThanOrEqual(full + 0.001);
        expect(line.space).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("puts a surah's name and the basmala before it, but no basmala where there is none", () => {
    const headings = (page: number) => setPage(pages[page - 1], {}).lines.filter((line) => line.kind !== "words");
    expect(headings(1)).toEqual([{ kind: "surah", surah: 1 }]);
    expect(headings(2)).toEqual([{ kind: "surah", surah: 2 }, { kind: "basmala", surah: 2 }]);
    // At-Tawbah opens without one.
    expect(headings(187)).toEqual([{ kind: "surah", surah: 9 }]);
    expect(headings(604).map((line) => `${line.kind} ${"surah" in line && line.surah}`)).toEqual([
      "surah 112", "basmala 112", "surah 113", "basmala 113", "surah 114", "basmala 114",
    ]);
  });

  it("gives each word its place in its verse and ends the verse with its marker", () => {
    const words = wordsOf(3);
    const verse = words.filter(({ verse }) => verse === "2:6");
    expect(verse.map(({ word }) => word)).toEqual(verse.map((_, i) => i));
    expect(verse.map(({ marker }) => marker)).toEqual(verse.map((_, i) => i === verse.length - 1));
    expect(verse.at(-1)!.text).toBe("٦");
  });
});

describe("flow", () => {
  it("keeps every word in order, inside the width, with each marker beside its last word", () => {
    for (const page of [1, 3, 50, 301, 585, 604]) {
      const words = wordsOf(page);
      const lines = flow(words, 11.4);
      expect(lines.flat()).toEqual(words);
      for (const line of lines) {
        expect(line[0].marker).toBe(false);
        if (line.length > 2) expect(line.reduce((sum: number, { glyph }: PageWord) => sum + glyph.width, 0)).toBeLessThanOrEqual(11.4);
      }
    }
  });
});
