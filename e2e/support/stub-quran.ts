import type { BrowserContext, Route } from "@playwright/test";

const fixture = (name: string): string => `e2e/fixtures/${name}`;

// Answers every request to another site from a saved response, so the tests never touch the
// network. The site's own content policy still applies to them.
export async function stubQuran(context: BrowserContext): Promise<void> {
  await context.route(/https:\/\/api\.quran\.com\/.*/, (route: Route) => {
    const url = route.request().url();
    if (/\/recitations\/.*\/by_ayah\//.test(url)) return route.fulfill({ path: fixture("audio-by-ayah.json") });
    if (/\/verses\/by_key\//.test(url)) return route.fulfill({ path: fixture("verse-by-key.json") });
    // Real words, with the verse number the API adds at the end.
    if (/\/verses\/by_chapter\//.test(url) && /[?&]words=true\b/.test(url)) {
      return route.fulfill({ path: fixture("words-by-chapter.json") });
    }
    if (/\/resources\//.test(url)) return route.fulfill({ path: fixture("resources.json") });
    return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
  });

  // Silence, so the player really plays.
  await context.route(
    /https:\/\/(verses\.quran\.com|[^/]*\.quranicaudio\.com|audio\.qurancdn\.com|everyayah\.com|server16\.mp3quran\.net)\/.*/,
    (route: Route) => route.fulfill({ path: fixture("silent.mp3"), contentType: "audio/mpeg" }),
  );
}
