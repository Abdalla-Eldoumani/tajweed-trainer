import { describe, expect, it } from "vitest";
import snapshots from "@/data/verse-snapshots.json";
import { quotedVerse } from "./quoted-verses";
import { inkLetters, textWords } from "./text-inks";
import { spokenWords } from "./verse-words";

const verses = Object.entries(snapshots as Record<string, { tajweedHtml: string }>);
const inksOf = (html: string) => [...new Set([...html.matchAll(/class="t-(\w+)"/g)].map(([, ink]) => ink))].sort();

// Where the page fonts and the rules part: a stop sign that the two editions have in different places, and the raa
// of 11:41 that leans to a kasrah.
const OTHERWISE = ["2:2:4", "6:20:8", "11:41:6", "26:50:3", "30:4:10"];

describe("textWords", () => {
  it("inks every quoted verse the way the page fonts do", () => {
    const different = verses.flatMap(([key, { tajweedHtml }]) => {
      const { words } = quotedVerse(key)!;
      return textWords(tajweedHtml, words).flatMap(({ text, markup }, i) => {
        const font = [...new Set(words[i].parts.flatMap(({ ink }) => (ink === "plain" ? [] : [ink])))].sort();
        const place = `${key}:${i + 1}`;
        return OTHERWISE.includes(place) || inksOf(markup).join() === font.join() ? [] : [`${place} ${text} ${inksOf(markup)} / ${font}`];
      });
    });
    expect(different).toEqual([]);
  });

  it("changes no letter", () => {
    for (const [key, { tajweedHtml }] of verses) {
      const bare = textWords(tajweedHtml).map(({ markup }) => markup.replace(/<[^>]*>/g, "").replaceAll("\u06e1", "\u0652").replace(/[\u08f0-\u08f2]/g, (mark) => "\u064b\u064c\u064d"["\u08f0\u08f1\u08f2".indexOf(mark)]));
      expect(bare, key).toEqual(spokenWords(tajweedHtml).map(({ text }) => text));
    }
  });
});

describe("inkLetters", () => {
  const word = (key: string, n: number) => {
    const words = spokenWords(verses.find(([own]) => own === key)![1].tajweedHtml);
    return inkLetters(words[n - 1].html, words[n - 2]?.text, words[n]?.text)
      .filter(({ ink }) => ink !== null)
      .map(({ text, ink }) => `${text[0]} ${ink}`);
  };

  it("inks one letter of a merge, not both", () => {
    // min rabbihim: the noon isn't said, and the raa isn't silent.
    expect(word("2:5", 4)).toContain("\u0646 silent");
    expect(word("2:5", 5)).not.toContain("\u0631 silent");
  });

  it("inks a hidden noon and leaves the letter after it", () => {
    // antum
    expect(word("2:85", 2)).toEqual(["\u0646 nose"]);
  });

  it("knows a heavy raa and a heavy laam from their vowels", () => {
    // The Name of Allah after a kasrah, and after a dammah
    expect(word("1:1", 2).join()).not.toContain("heavy");
    expect(word("112:1", 3).join()).toContain("\u0644 heavy");
  });
});
