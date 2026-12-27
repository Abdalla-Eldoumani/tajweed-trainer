import { describe, it, expect } from "vitest";
import snapshots from "@/data/verse-snapshots.json";
import { locateWords, splitWords, verseMarkup } from "@/lib/verse-words";

// Dictionary words, none of them from a verse.
const HE_WROTE = "\u0643\u064e\u062a\u064e\u0628\u064e";
const IT_WAS_WRITTEN = "\u0643\u064f\u062a\u0650\u0628\u064e";
const WAW = "\u0648\u064e";
const PAUSE = "\u06d6";
// "After what": the reciters' timings count these two as one word.
const AFTER_WHAT = "\u0628\u064e\u0639\u0652\u062f\u064e \u0645\u064e\u0627";

describe("locateWords", () => {
  it("tells apart two words that differ only in a vowel", () => {
    expect(locateWords(IT_WAS_WRITTEN, HE_WROTE)).toBeNull();
    expect(locateWords(`${IT_WAS_WRITTEN} ${HE_WROTE}`, HE_WROTE)).toEqual({ first: 1, last: 1 });
  });

  it("refuses a word whose last vowel is missing", () => {
    expect(locateWords(HE_WROTE, HE_WROTE.slice(0, -1))).toBeNull();
  });

  it("lets a quote leave off a joined waw and a pause mark", () => {
    const verse = `${IT_WAS_WRITTEN} ${WAW}${HE_WROTE}${PAUSE}`;
    expect(locateWords(verse, HE_WROTE)).toEqual({ first: 1, last: 1 });
  });

  it("counts a pair that the timings join as one word", () => {
    expect(locateWords(`${AFTER_WHAT} ${HE_WROTE}`, HE_WROTE)).toEqual({ first: 1, last: 1 });
  });
});

describe("splitWords", () => {
  it("cuts a colour that runs across two words", () => {
    expect(splitWords('al<tajweed class="ikhafa">f b</tajweed>et')).toEqual([
      { html: 'al<tajweed class="ikhafa">f</tajweed>', spoken: 0 },
      { html: '<tajweed class="ikhafa">b</tajweed>et', spoken: 1 },
    ]);
  });

  it("cuts one colour inside another", () => {
    const [first, second] = splitWords('<tajweed class="a">x<tajweed class="b">y z</tajweed></tajweed>');
    expect(first.html).toBe('<tajweed class="a">x<tajweed class="b">y</tajweed></tajweed>');
    expect(second.html).toBe('<tajweed class="a"><tajweed class="b">z</tajweed></tajweed>');
  });

  it("doesn't count a quarter sign or the verse number as words", () => {
    const words = splitWords('\u06de alpha beta <span class="end">1</span>');
    expect(words.map((w) => w.spoken)).toEqual([null, 0, 1, null]);
  });

  it("keeps a pair that the timings join in one word", () => {
    const words = splitWords(`${AFTER_WHAT} alpha`);
    expect(words).toEqual([
      { html: AFTER_WHAT, spoken: 0 },
      { html: "alpha", spoken: 1 },
    ]);
  });

  it("leaves the text of every stored verse as it was", () => {
    const text = (html: string) => html.replace(/<[^>]*>/g, "");
    for (const [verse, { tajweedHtml }] of Object.entries(snapshots)) {
      const joined = splitWords(tajweedHtml).map((w) => text(w.html)).join(" ");
      expect(joined, verse).toBe(text(tajweedHtml).trim());
    }
  });
});

describe("verseMarkup", () => {
  const VERSE = 'alpha <tajweed class="ikhafa">beta g</tajweed>amma <span class="end">1</span>';

  it("keeps the verse number with the last word", () => {
    expect(verseMarkup(VERSE)).toContain('amma <span class="end">1</span></span>');
  });

  it("marks one word", () => {
    expect(verseMarkup(VERSE, { first: 1, last: 1 })).toContain(
      '<mark><tajweed class="ikhafa">beta</tajweed></mark>',
    );
  });

  it("marks words that run up to the verse number", () => {
    document.body.innerHTML = verseMarkup(VERSE, { first: 1, last: 2 });
    expect(document.querySelector("mark")?.textContent).toBe("beta gamma");
    expect(document.querySelector(".verse-tail")?.textContent).toBe("beta gamma 1");
  });
});
