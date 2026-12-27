import { describe, expect, it } from "vitest";
import { parsePage } from "./glyphs";
import { rawGlyphPage } from "./mushaf-glyphs";
import { mapPage, strokes, type MapPage } from "./mushaf-map";
import { TOTAL_MUSHAF_PAGES, versesForPage } from "./navigation";

const PAGES = Array.from({ length: TOTAL_MUSHAF_PAGES }, (_, i) => i + 1);
const maps = PAGES.map((page) => mapPage(parsePage(rawGlyphPage(page))));
const length = (drawn: ReturnType<typeof strokes>) => drawn.reduce((sum, [, from, to]) => sum + to - from, 0);

describe("the drawing of a page", () => {
  it("has the end of every verse on the page, in order", () => {
    maps.forEach(({ ends }, i) => {
      expect(ends, `page ${i + 1}`).toHaveLength(versesForPage(i + 1).length);
      expect([...ends].sort((a, b) => a - b), `page ${i + 1}`).toEqual(ends);
    });
  });

  it("has the fifteen lines of the print on every page after the first two", () => {
    maps.slice(2).forEach(({ lines }, i) => expect(lines, `page ${i + 3}`).toHaveLength(15));
  });

  it("covers the page once when its verses are drawn one by one", () => {
    maps.forEach((map, i) => {
      const last = map.ends.length - 1;
      const apart = map.ends.reduce((sum, _, verse) => sum + length(strokes(map, verse - 1, verse)), 0);
      expect(apart, `page ${i + 1}`).toBe(length(strokes(map, -1, last)));
    });
  });

  it("goes from the end of one verse to the end of the next, round the lines between them", () => {
    const map: MapPage = { lines: [0, -1, 10, 0], ends: [40, 350] };
    expect(strokes(map, -1, 0)).toEqual([[0, 0, 40]]);
    // The surah's name on the second line has no verse on it, and the third line stands in on both sides.
    expect(strokes(map, 0, 1)).toEqual([[0, 40, 100], [2, 10, 90], [3, 0, 50]]);
  });
});
