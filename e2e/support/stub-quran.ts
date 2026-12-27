import type { BrowserContext, Route } from "@playwright/test";
import wordsByChapter from "../fixtures/words-by-chapter.json" with { type: "json" };

const fixture = (name: string): string => `e2e/fixtures/${name}`;

/** The words of al-Fatihah as the API sends them, with the verse's number at the end of each verse. */
export const FATIHAH = wordsByChapter.verses;

// Answers every request to another site from a saved response, so the tests never touch the
// network. The site's own content policy still applies to them.
export async function stubQuran(context: BrowserContext): Promise<void> {
  await context.route(/https:\/\/api\.quran\.com\/.*/, (route: Route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace("/api/v4", "");
    if (/^\/recitations\/.*\/by_ayah\//.test(path)) return route.fulfill({ path: fixture("audio-by-ayah.json") });
    if (path.startsWith("/resources/")) return route.fulfill({ path: fixture("resources.json") });
    if (/^\/tafsirs\//.test(path)) return route.fulfill({ json: { tafsir: { text: "What the tafsir says." } } });
    if (path === "/search") return route.fulfill({ path: fixture("search.json") });
    if (path.startsWith("/verses/by_key/")) {
      if (url.searchParams.has("translations")) return route.fulfill({ json: { verse: { translations: [{ text: "What the translation says." }] } } });
      const verse = FATIHAH.find(({ verse_key }) => path.endsWith(`/${verse_key}`));
      // Real words, with the verse number that the API adds at the end.
      if (url.searchParams.get("words") === "true" && verse) return route.fulfill({ json: { verse } });
      return route.fulfill({ path: fixture("verse-by-key.json") });
    }
    return route.fulfill({ json: {} });
  });

  // A box for every word, in place of the mushaf's own fonts.
  await context.route(/https:\/\/verses\.quran\.foundation\/.*/, (route: Route) => route.fulfill({ path: fixture("boxes.woff2"), contentType: "font/woff2" }));

  // Silence, so the player really plays.
  await context.route(
    /https:\/\/(verses\.quran\.com|[^/]*\.quranicaudio\.com|audio\.qurancdn\.com|everyayah\.com|server16\.mp3quran\.net)\/.*/,
    (route: Route) => route.fulfill({ path: fixture("silent.mp3"), contentType: "audio/mpeg" }),
  );
}
