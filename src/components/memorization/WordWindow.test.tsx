import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { SettingsProvider } from "@/hooks/useSettings";
import type { VerseWord } from "@/lib/types";
import { WordWindow } from "./WordWindow";

const words = (...texts: string[]): VerseWord[] =>
  texts.map((textUthmani, i) => ({
    position: i + 1,
    textUthmani,
    transliteration: null,
    translation: null,
    audioUrl: null,
  }));

function show(tajweedHtml: string, verse: VerseWord[], start: number, end: number) {
  return render(
    <SettingsProvider>
      <WordWindow tajweedHtml={tajweedHtml} words={verse} start={start} end={end} />
    </SettingsProvider>,
  ).container;
}

describe("WordWindow", () => {
  it("shows its words in colour and leaves the others out of the page", () => {
    const html = 'al<tajweed class="ikhafa">f b</tajweed>et gamma';
    const box = show(html, words("alf", "bet", "gamma"), 0, 1);
    expect(box.textContent).toBe("alf bet");
    expect(box.querySelectorAll("tajweed")).toHaveLength(2);
  });

  it("falls back to plain words when the two texts don't match up", () => {
    const box = show("alpha beta", words("one", "two", "three"), 1, 2);
    expect(box.textContent).toBe("two three");
  });
});
