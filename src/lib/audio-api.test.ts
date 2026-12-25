import { describe, it, expect } from "vitest";
import { activeWordIndex, fetchAudioUrl, type WordSegment } from "@/lib/audio-api";
import { BAD_FILES, EVERYAYAH_FOLDER } from "@/lib/reciters";

describe("recordings that hold the wrong thing", () => {
  const reciterOf = (folder: string) => Object.keys(EVERYAYAH_FOLDER).find((id) => EVERYAYAH_FOLDER[id] === folder);
  const verses = BAD_FILES.flatMap(([folder, surah, first, last]) =>
    Array.from({ length: last - first + 1 }, (_, i) => ({ folder, surah, ayah: first + i })),
  );

  it("never gives a listed verse an address", async () => {
    expect(verses).toContainEqual({ folder: "Khalefa_Al_Tunaiji_64kbps", surah: 14, ayah: 50 });
    for (const { folder, surah, ayah } of verses) {
      const reciter = reciterOf(folder);
      expect(reciter, folder).toBeDefined();
      expect(await fetchAudioUrl(surah, ayah, reciter), `${folder} ${surah}:${ayah}`).toBeNull();
    }
  });

  it("still plays the verses around them", async () => {
    expect(await fetchAudioUrl(14, 51, "ea-khalifa-al-tunaiji")).toBe(
      "https://everyayah.com/data/Khalefa_Al_Tunaiji_64kbps/014051.mp3",
    );
    expect(await fetchAudioUrl(50, 11, "ea-ahmed-al-ajmi")).toMatch(/050011\.mp3$/);
    expect(await fetchAudioUrl(14, 1, "ea-ghamdi")).toMatch(/014001\.mp3$/);
  });
});

// Real captured segments: verse 1:2, reciter 12 (Al-Husary, the default), four
// words, confirmed live on 2026-06-13. Each tuple is
// [wordStartIndex, wordEndIndexExclusive, startMs, endMs].
const SAMPLE: WordSegment[] = [
  [0, 1, 250, 1060],
  [1, 2, 1070, 1950],
  [2, 3, 1960, 2660],
  [3, 4, 2670, 4360],
];

describe("word-segment fixture shape (verse 1:2, reciter 12)", () => {
  it("every entry is a 4-number tuple", () => {
    expect(SAMPLE).toHaveLength(4);
    for (const s of SAMPLE) {
      expect(s).toHaveLength(4);
      for (const n of s) expect(typeof n).toBe("number");
    }
  });

  it("word indices are 0-based and contiguous", () => {
    SAMPLE.forEach((s, i) => {
      expect(s[0]).toBe(i);
      expect(s[1]).toBe(i + 1);
    });
  });

  it("segment times are non-negative, ordered, and non-overlapping", () => {
    for (let i = 0; i < SAMPLE.length; i++) {
      const [, , start, end] = SAMPLE[i];
      expect(start).toBeGreaterThanOrEqual(0);
      expect(end).toBeGreaterThan(start);
      if (i > 0) expect(start).toBeGreaterThanOrEqual(SAMPLE[i - 1][3]);
    }
  });
});

describe("activeWordIndex - mid-segment lookup", () => {
  const cases = [
    { ms: 690, word: 0 },
    { ms: 1470, word: 1 },
    { ms: 2280, word: 2 },
    { ms: 3070, word: 3 },
    { ms: 4359, word: 3 }, // last ms inside the final segment (end is exclusive)
  ];
  for (const c of cases) {
    it(`picks word ${c.word} at ${c.ms}ms`, () => {
      expect(activeWordIndex(SAMPLE, c.ms)).toBe(c.word);
    });
  }
});

describe("activeWordIndex - out-of-range and gap fallback", () => {
  it("landmine: returns -1 before, after, and in a gap (silent fallback)", () => {
    expect(activeWordIndex(SAMPLE, 0)).toBe(-1); // before the first word starts
    expect(activeWordIndex(SAMPLE, 200)).toBe(-1); // still in the lead-in
    expect(activeWordIndex(SAMPLE, 1065)).toBe(-1); // gap between word 0 and word 1
    expect(activeWordIndex(SAMPLE, 5000)).toBe(-1); // past the final word
  });

  it("returns -1 for empty segments", () => {
    expect(activeWordIndex([], 1000)).toBe(-1);
  });

  it("treats a segment end as exclusive (endMs itself is a miss)", () => {
    // 1060 is the exclusive end of word 0 and before word 1 starts (1070).
    expect(activeWordIndex(SAMPLE, 1060)).toBe(-1);
  });
});
