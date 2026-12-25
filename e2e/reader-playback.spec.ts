import { test, expect, seedProgress, expectNoConsoleErrors } from "./support/fixtures";
import { openReader, openVerse, panelOf, verseOf } from "./support/reader";
import type { Page } from "@playwright/test";

const playing = (page: Page, key: string) => expect(verseOf(page, key)).toHaveAttribute("aria-current", "true");

test("a tap opens the verse and only Play starts it", async ({ page, consoleErrors }) => {
  await openReader(page, "/mushaf/page/1");
  const panel = await openVerse(page, "1:1");
  await expect(verseOf(page, "1:1")).not.toHaveAttribute("aria-current", "true");

  await panel.getByRole("button", { name: "Play this verse" }).click();
  await playing(page, "1:1");
  expectNoConsoleErrors(consoleErrors);
});

test("a verse's name is its own text", async ({ page }) => {
  await openReader(page, "/mushaf/page/1");
  for (const key of ["1:1", "1:4"]) {
    const verse = verseOf(page, key);
    const text = (await verse.innerText()).trim();
    expect(text.length).toBeGreaterThan(10);
    await expect(page.getByRole("button", { name: text })).toHaveCount(1);
    await expect(verse).toHaveAccessibleDescription(`Open verse ${key}`);
  }
});

// The player's <audio> is never added to the page, so catch it as it's made.
async function audioRate(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as { player: HTMLAudioElement }).player.playbackRate);
}

test("slow playback stays slow from one verse to the next", async ({ page, context }) => {
  await context.addInitScript(() => {
    const Original = window.Audio;
    window.Audio = function () {
      const audio = new Original();
      Object.assign(window, { player: audio });
      return audio;
    } as unknown as typeof Audio;
  });
  await openReader(page, "/mushaf/page/604");
  const panel = await openVerse(page, "112:1");
  await panel.getByRole("button", { name: "0.5" }).click();
  await panel.getByRole("button", { name: "Play surah from this point onwards" }).click();

  await playing(page, "112:1");
  await expect.poll(() => audioRate(page)).toBe(0.5);
  await playing(page, "112:2");
  expect(await audioRate(page)).toBe(0.5);
});

test("each word lights up in a verse that opens a quarter", async ({ page, context }) => {
  // The real timings of 2:26. They don't count the mark in front of it.
  await context.route(/\/verses\/by_key\/2:26/, (route) => route.fulfill({ path: "e2e/fixtures/timings-2-26.json" }));
  await openReader(page, "/mushaf/page/5");
  const panel = await openVerse(page, "2:26");
  await panel.getByRole("button", { name: "Play this verse" }).click();

  const lit = page.locator('[data-verse-key="2:26"] .mushaf-word-active');
  await expect(lit.first()).toBeVisible();
  expect(await lit.first().innerText()).not.toContain("\u06DE");
});

test.describe("a reciter without 41:51", () => {
  const message = "This reciter's audio for this verse is missing or wrong. Pick another reciter to hear it.";

  test.beforeEach(({ context }) => seedProgress(context, { settings: { reciter: "ea-nabil-ar-rifai" } }));

  test("says so when that verse is picked", async ({ page }) => {
    await openReader(page, "/mushaf/page/482");
    const panel = await openVerse(page, "41:51");
    await panel.getByRole("button", { name: "Play this verse" }).click();
    await expect(panel.getByRole("alert")).toContainText(message);
  });

  test("goes on to the next verse on the way through the surah", async ({ page }) => {
    const files: string[] = [];
    page.on("request", (request) => {
      if (request.url().startsWith("https://everyayah.com/")) files.push(request.url().slice(-10));
    });
    await openReader(page, "/mushaf/page/482");
    const panel = await openVerse(page, "41:50");
    await panel.getByRole("button", { name: "Play surah from this point onwards" }).click();

    await playing(page, "41:50");
    await playing(page, "41:52");
    expect(files).toContain("041052.mp3");
    expect(files).not.toContain("041051.mp3");
  });
});

test("a failed load says so, and Play tries it again", async ({ page, context }) => {
  const recordings = /quranicaudio\.com/;
  await context.route(recordings, (route) => route.abort());
  await openReader(page, "/mushaf/page/1");
  const panel = await openVerse(page, "1:1");
  await panel.getByRole("button", { name: "Play this verse" }).click();
  await expect(panel.getByRole("alert")).toContainText("Couldn't load the audio. Check your connection.");

  await context.unroute(recordings);
  await panel.getByRole("button", { name: "Play", exact: true }).click();
  await expect(panel.getByRole("alert")).toHaveCount(0);
  await playing(page, "1:1");
});

test("arrow keys turn the page, but not with Alt held or inside the panel", async ({ page }) => {
  await openReader(page, "/mushaf/page/3");
  await page.keyboard.press("Alt+ArrowLeft");

  await openVerse(page, "2:6");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  await expect(panelOf(page)).toHaveCSS("opacity", "0");

  // Had either of those turned a page, this would end up somewhere else.
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page 4");
  await expect(page).toHaveURL(/\/mushaf\/page\/4$/);
});

test("on a phone the page starts near the top", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/mushaf/page/42");
  const top = await page.locator(".mushaf-frame").evaluate((el) => el.getBoundingClientRect().top);
  expect(top).toBeLessThan(200);
});
