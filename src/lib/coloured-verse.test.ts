import { describe, it, expect } from "vitest";
import snapshots from "@/data/verse-snapshots.json";
import { colourVerse, verseText } from "@/lib/coloured-verse";

// Latin letters stand in for the Arabic ones, so no verse is typed here.
const NUMBER = "<span class=end>1</span>";

describe("verseText", () => {
  it("puts a pause sign on the word before it", () => {
    expect(verseText("alpha \u06d6 beta")).toBe("alpha\u200c\u06d6 beta");
  });

  it("puts the small seen of a saktah on its word", () => {
    expect(verseText("alpha \u06dc beta")).toBe("alpha\u06dc beta");
  });

  it("writes a tanween before baa as one vowel and the small meem", () => {
    expect(verseText("alph\u064c\u06e2 b")).toBe("alph\u064f\u06e2 b");
  });

  it("leaves any other tanween alone", () => {
    expect(verseText("alph\u064c beta")).toBe("alph\u064c beta");
  });
});

describe("colourVerse", () => {
  it("keeps a letter that the coloured text leaves out", () => {
    expect(colourVerse("alpha gamma", `alpha <tajweed class=ikhafa>g</tajweed>mma ${NUMBER}`)).toBe(
      `alpha <tajweed class=ikhafa>g</tajweed>amma ${NUMBER}`,
    );
  });

  it("keeps a space that the coloured text leaves out", () => {
    expect(colourVerse("alpha beta gamma", "alphabeta <tajweed class=ikhafa>g</tajweed>amma")).toBe(
      "alpha beta <tajweed class=ikhafa>g</tajweed>amma",
    );
  });

  it("keeps a colour that runs across two words", () => {
    expect(colourVerse("alpha beta", "alph<tajweed class=ikhafa>a b</tajweed>eta")).toBe(
      "alph<tajweed class=ikhafa>a b</tajweed>eta",
    );
  });

  it("doesn't colour a noon as merged when the reciter pauses on it", () => {
    expect(colourVerse("m\u06dc r", "<tajweed class=idgham_wo_ghunnah>m\u06dc r</tajweed>")).toBe("m\u06dc r");
  });

  it("colours a long vowel with the madd sign as the longer madd", () => {
    expect(colourVerse("al\u0653", "a<tajweed class=madda_normal>l\u0653</tajweed>")).toBe(
      "a<tajweed class=madda_obligatory>l\u0653</tajweed>",
    );
  });

  it("colours a hidden noon that the markup misses", () => {
    expect(colourVerse("alpha \u0646\u062f", "alpha \u0646\u062f")).toBe("alpha <tajweed class=ikhafa>\u0646</tajweed>\u062f");
  });

  it("colours a long madd that the markup misses, by what comes after it", () => {
    expect(colourVerse("al\u0653 beta", "al\u0653 beta")).toBe("a<tajweed class=madda_obligatory>l\u0653</tajweed> beta");
    expect(colourVerse("al\u0653\u0621", "al\u0653\u0621")).toBe("a<tajweed class=madda_obligatory>l\u0653</tajweed>\u0621");
    expect(colourVerse("al\u0653b", "al\u0653b")).toBe("a<tajweed class=madda_necessary>l\u0653</tajweed>b");
  });

  it("gave every stored verse the letters of its plain text", () => {
    for (const [verse, { arabic, tajweedHtml }] of Object.entries(snapshots)) {
      const letters = tajweedHtml.replace(/ <span.*$/, "").replace(/<[^>]*>/g, "");
      expect(letters, verse).toBe(arabic);
    }
  });
});
