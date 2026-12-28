import { describe, expect, it } from "vitest";
import { toSafeAudioUrl } from "./media-url";
import { getYounesSurahUrl, YOUNES_SURAHS } from "./mp3quran-url";

describe("the recitation of Warsh", () => {
  it("has one file for each surah, with three digits", () => {
    expect(getYounesSurahUrl(1)).toBe("https://cdn.mp3quran.net/audio/younes-souilass/r1/001.mp3");
    expect(getYounesSurahUrl(93)).toMatch(/\/093\.mp3$/);
  });

  it("comes from a host the site plays from", () => {
    expect(toSafeAudioUrl(getYounesSurahUrl(1), "")).toBe(getYounesSurahUrl(1));
  });

  it("lists 65 surahs in order, each of them once", () => {
    expect(YOUNES_SURAHS).toHaveLength(65);
    expect(YOUNES_SURAHS).toEqual([...new Set(YOUNES_SURAHS)].sort((a, b) => a - b));
    expect(YOUNES_SURAHS.every((surah) => surah >= 1 && surah <= 114)).toBe(true);
  });
});
