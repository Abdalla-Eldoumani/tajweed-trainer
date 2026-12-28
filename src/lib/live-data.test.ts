// Asks for one of everything the site shows or plays. An address that starts to answer with nothing doesn't fail
// anywhere else, and that's how the tafsir once went missing. It needs the network, so it only runs with
// npm run test:live, which .github/workflows/live-data.yml does every week.

import { describe, expect, it } from "vitest";
import { fetchSegments, fetchAudioUrl } from "./audio-api";
import { toSafeAudioUrl } from "./media-url";
import { getYounesSurahUrl } from "./mp3quran-url";
import { pageFontUrl } from "./page-font";
import {
  getChaptersIndex,
  getResourceTafsirs,
  getResourceTranslations,
  getTafsir,
  getTajweedPage,
  getTajweedVerse,
  getTranslation,
  getWordsForVerse,
  searchVerses,
} from "./quran-api";
import { CURATED_TAFSIRS, CURATED_TRANSLATIONS } from "./reading-resources";
import { DEFAULT_RECITER_ID, RECITATIONS } from "./reciters";
import { wordAudioUrl } from "./word-audio";

const MUYASSAR = { id: 16, name: "at-Tafsir al-Muyassar" };

describe.runIf(import.meta.env.MODE === "live")("Quran.com still sends", { timeout: 30_000, retry: 2 }, () => {
  it.each([...CURATED_TAFSIRS, MUYASSAR])("the tafsir: $name", async ({ id }) => {
    expect((await getTafsir("2:255", id))?.length).toBeGreaterThan(100);
  });

  it.each(CURATED_TRANSLATIONS)("the translation: $name", async ({ id }) => {
    expect((await getTranslation("2:255", id))?.length).toBeGreaterThan(100);
  });

  it("a page's verses with their colours", async () => {
    const { verses } = await getTajweedPage(3, ["2:6", "2:7"]);
    expect(verses[0].tajweedHtml).toContain("<tajweed class=");
  });

  it("one verse with its colours", async () => {
    expect(await getTajweedVerse("112:1")).toContain("<tajweed class=");
  });

  it("the words of a verse, with their sound and meaning", async () => {
    const words = await getWordsForVerse("112:1");
    expect(words).toHaveLength(4);
    expect(words.every(({ textUthmani, transliteration, translation }) => textUthmani && transliteration && translation)).toBe(true);
  });

  it("the surahs, and the lists of translations and tafsirs", async () => {
    expect(await getChaptersIndex()).toHaveLength(114);
    expect((await getResourceTranslations()).length).toBeGreaterThan(20);
    expect((await getResourceTafsirs()).length).toBeGreaterThan(5);
  });

  it("verses for a search", async () => {
    expect((await searchVerses("mercy")).verses.length).toBeGreaterThan(5);
  });

  it("the time of each word in a recitation", async () => {
    expect((await fetchSegments(112, 1, DEFAULT_RECITER_ID))?.length).toBeGreaterThan(3);
  });

  it("a word by itself, and the fonts", async () => {
    const files = [
      wordAudioUrl(112, 1, 1),
      pageFontUrl(604),
      "https://verses.quran.foundation/fonts/quran/hafs/uthmanic_hafs/UthmanicHafs1Ver18.woff2",
      "https://verses.quran.foundation/fonts/quran/surah-names/v1/sura_names.woff2",
    ];
    for (const file of files) expect((await fetch(file!, { method: "HEAD" })).status, file!).toBe(200);
  });
});

describe.runIf(import.meta.env.MODE === "live")("There's still a recording", { timeout: 30_000, retry: 2 }, () => {
  // Where a file has moved, the browser only follows to a host that the site allows. It once didn't, for Warsh.
  const answers = async (url: string | null) => {
    const { status, url: end } = await fetch(url!, { method: "HEAD" });
    expect(status, end).toBe(200);
    expect(toSafeAudioUrl(end, ""), end).toBe(end);
  };

  it.each(RECITATIONS)("by $nameEn ($id)", async ({ id }) => answers(await fetchAudioUrl(112, 1, id)));

  it("of Warsh", () => answers(getYounesSurahUrl(1)));
});
