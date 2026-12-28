import { expect, expectNoConsoleErrors, seedProgress, test } from "./support/fixtures";
import { openVerse, panelOf, verseOf } from "./support/reader";
import type { Page } from "@playwright/test";

const playing = (page: Page, key: string) => expect(verseOf(page, key)).toHaveAttribute("aria-current", "true");

test("a press opens the verse and only Play starts it", async ({ page, consoleErrors }) => {
  await page.goto("/mushaf/page/1");
  const panel = await openVerse(page, "1:1");
  await expect(verseOf(page, "1:1")).not.toHaveAttribute("aria-current", "true");

  await panel.getByRole("button", { name: "Play this verse" }).click();
  await playing(page, "1:1");
  expectNoConsoleErrors(consoleErrors);
});

test("a screen reader gets every word of the page and a button for each verse", async ({ page }) => {
  await page.goto("/mushaf/page/1");
  for (const key of ["1:1", "1:4"]) {
    const words = await page.locator(`span[data-verse-key="${key}"] .q-text`).allInnerTexts();
    expect(words.join(" ").length).toBeGreaterThan(10);
    await expect(page.getByRole("button", { name: `Open verse ${key}` })).toHaveCount(1);
  }
  // The drawn glyphs mean nothing to anybody who listens.
  expect(await page.locator('.q-glyph:not([aria-hidden="true"])').count()).toBe(0);
});

// The player's <audio> is never added to the page, so catch it as it's made. A verse's panel makes another one.
async function audioRate(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as { player: HTMLAudioElement }).player.playbackRate);
}

test("slow playback stays slow from one verse to the next", async ({ page, context }) => {
  await context.addInitScript(() => {
    const Original = window.Audio;
    window.Audio = function () {
      const audio = new Original();
      if (!("player" in window)) Object.assign(window, { player: audio });
      return audio;
    } as unknown as typeof Audio;
  });
  await page.goto("/mushaf/page/604");
  const panel = await openVerse(page, "112:1");
  await panel.getByRole("combobox", { name: "Speed" }).selectOption({ label: "half speed" });
  await panel.getByRole("button", { name: "Play on from here" }).click();

  await playing(page, "112:1");
  await expect.poll(() => audioRate(page)).toBe(0.5);
  await playing(page, "112:2");
  expect(await audioRate(page)).toBe(0.5);
});

test("each word lights up in a verse that opens a quarter", async ({ page, context }) => {
  // The real timings of 2:26. They don't count the mark in front of it.
  await context.route(/\/verses\/by_key\/2:26\?audio=/, (route) => route.fulfill({ path: "e2e/fixtures/timings-2-26.json" }));
  await page.goto("/mushaf/page/5");
  const panel = await openVerse(page, "2:26");
  await panel.getByRole("button", { name: "Play this verse" }).click();

  const lit = page.locator('[data-verse-key="2:26"][data-state~="lit"]');
  await expect(lit).toHaveCount(1);
  expect(await lit.innerText()).not.toContain("\u06DE");
});

test.describe("a reciter without a good 41:51", () => {
  test.beforeEach(({ context }) => seedProgress(context, { settings: { reciter: "ea-nabil-ar-rifai" } }));

  test("says who reads that verse instead", async ({ page }) => {
    await page.goto("/mushaf/page/482");
    const panel = await openVerse(page, "41:51");
    await expect(panel.getByText(/^Nabil ar-Rifai has no good recording of this verse, so Mahmoud Khalil Al-Husary/)).toBeVisible();
    const asked = page.waitForRequest(/\/recitations\/12\/by_ayah\/41:51/);
    await panel.getByRole("button", { name: "Play this verse" }).click();
    await asked;
    await playing(page, "41:51");
  });

  test("has that verse read by somebody else on the way through the surah, and goes on himself", async ({ page }) => {
    const files: string[] = [];
    page.on("request", (request) => {
      if (request.url().startsWith("https://everyayah.com/")) files.push(request.url().slice(-10));
    });
    await page.goto("/mushaf/page/482");
    const panel = await openVerse(page, "41:50");
    await panel.getByRole("button", { name: "Play on from here" }).click();

    await playing(page, "41:50");
    await playing(page, "41:51");
    await playing(page, "41:52");
    expect(files).toContain("041052.mp3");
    expect(files).not.toContain("041051.mp3");
  });
});

test("a failed load says so, and trying again plays it", async ({ page, context }) => {
  const recordings = /quranicaudio\.com/;
  await context.route(recordings, (route) => route.abort());
  await page.goto("/mushaf/page/1");
  const panel = await openVerse(page, "1:1");
  await panel.getByRole("button", { name: "Play this verse" }).click();
  const alert = page.getByRole("alert").filter({ hasText: "Couldn’t load the audio. Check your connection.", visible: true });
  await expect(alert).toBeVisible();

  await context.unroute(recordings);
  await alert.getByRole("button", { name: "Try again" }).click();
  await expect(alert).toHaveCount(0);
  await playing(page, "1:1");
});

test("arrow keys turn the page, but not with Alt held or inside the panel", async ({ page }) => {
  await page.goto("/mushaf/page/3");
  const panel = await openVerse(page, "2:6");
  await page.keyboard.press("Alt+ArrowLeft");
  await panel.getByRole("button", { name: "Play this verse" }).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  await expect(panelOf(page)).toHaveCount(0);

  // Had either of those turned a page, this would end up somewhere else.
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page 4");
  await expect(page).toHaveURL(/\/mushaf\/page\/4$/);
});

test("on a phone the page starts near the top", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/mushaf/page/42");
  const top = await page.locator(".m-frame").evaluate((el) => el.getBoundingClientRect().top);
  expect(top).toBeLessThan(200);
});

test("on a phone a word opens in a sheet, and the page behind it keeps still", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/mushaf/page/3");
  await openVerse(page, "2:6");
  const before = await page.evaluate(() => scrollY);
  await page.mouse.move(180, 60);
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => scrollY)).toBe(before);
  await page.keyboard.press("Escape");
  await expect(panelOf(page)).toHaveCount(0);
});

test("a link to a verse opens it without a sound", async ({ page }) => {
  await page.goto("/mushaf/page/3?v=2:14");
  await expect(panelOf(page)).toBeVisible();
  await expect(panelOf(page)).toHaveAccessibleName("Al-Baqarah 2:14");
  await expect(verseOf(page, "2:14")).not.toHaveAttribute("aria-current", "true");
});

test("the notes under the letters come and go", async ({ page }) => {
  await page.goto("/mushaf/page/1");
  await expect(page.locator(".m-row .q-note")).toHaveCount(0);
  await expect(async () => {
    await page.getByRole("checkbox", { name: "Notes" }).check({ timeout: 1000 });
    await expect(page.locator(".m-row .q-note > b").first()).toBeVisible({ timeout: 1000 });
  }).toPass();
  // Each one names what to do, and has a line up to its letter.
  for (const note of await page.locator(".m-row .q-note").all()) {
    expect((await note.locator("b").innerText()).trim()).not.toBe("");
    expect(await note.locator("i").count()).toBeGreaterThan(0);
  }
  await page.getByRole("checkbox", { name: "Notes" }).uncheck();
  await expect(page.locator(".m-row .q-note")).toHaveCount(0);
});

test("without the mushaf's own font the page is written in letters instead", async ({ page, context }) => {
  await context.route(/verses\.quran\.foundation/, (route) => route.abort());
  await page.goto("/mushaf/page/1");
  await expect(page.locator(".m-row .q-text-version").first()).toBeVisible();
  await expect(page.locator(".m-row .q-glyph")).toHaveCount(0);
  await expect(page.locator(".m-row .q-text-version .t-heavy").first()).toBeVisible();
});

test("the recitation of Warsh asks first, plays what was recorded, and says when it can't", async ({ page }) => {
  await page.goto("/mushaf");
  const surah = page.getByRole("combobox", { name: "Choose a surah" });
  await expect(surah.getByRole("option")).toHaveCount(65);
  await page.getByRole("button", { name: "Play Al-Fatihah" }).click();
  await page.getByRole("button", { name: "I understand" }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();

  await page.route("https://cdn.mp3quran.net/**", (route) => route.abort());
  await surah.selectOption("2");
  await page.getByRole("button", { name: "Play Al-Baqarah" }).click();
  await expect(page.getByText("Couldn’t load the audio.")).toBeVisible();

  await page.unroute("https://cdn.mp3quran.net/**");
  await page.getByRole("button", { name: "Play Al-Baqarah" }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
});
