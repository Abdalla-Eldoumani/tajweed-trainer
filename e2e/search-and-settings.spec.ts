import { expect, expectNoConsoleErrors, readProgress, seedProgress, test } from "./support/fixtures";
import type { Page } from "@playwright/test";

const look = async (page: Page, words: string) => {
  await page.goto("/search");
  await page.getByRole("searchbox").fill(words);
};
const verses = (page: Page) => page.locator("section").filter({ has: page.getByRole("heading", { name: /^In the Qur.an$/ }) }).getByRole("listitem");

test("a search finds verses with the words marked, and the address keeps it", async ({ page, consoleErrors }) => {
  await look(page, "mercy");
  await expect(verses(page)).toHaveCount(3);
  await expect(verses(page).first().locator("em, strong, b, mark").filter({ hasText: "Merciful" }).first()).toBeVisible();
  await expect(page).toHaveURL(/\?q=mercy$/);
  await verses(page).nth(1).getByRole("link", { name: /1:3/ }).click();
  await expect(page).toHaveURL(/\/mushaf\/page\/1\?v=1:3$/);
  await page.goBack();
  await expect(page.getByRole("searchbox")).toHaveValue("mercy");
  await expect(verses(page)).toHaveCount(3);
  expectNoConsoleErrors(consoleErrors);
});

test("only the verses somebody knows, for whoever asks", async ({ page, context }) => {
  await seedProgress(context, { memorizedVerses: ["1:3"] });
  await look(page, "mercy");
  await page.getByRole("checkbox", { name: "Only verses I know by heart" }).check();
  await expect(verses(page)).toHaveCount(1);
  await expect(verses(page)).toContainText("1:3");
});

test("a surah, a lesson, a rule and a verse by its number are found without a connection to anywhere", async ({ page, context }) => {
  await context.route(/api\.quran\.com/, (route) => route.abort());
  for (const [words, href] of [["Yusuf", "/mushaf/surah/12"], ["qalqalah", "/learn/qalqalah"], ["iqlab", "/learn/noon-sakinah#iqlab"], ["2:255", "/mushaf/page/42?v=2:255"]]) {
    await look(page, words);
    await expect(page.getByRole("main").locator(`a[href="${href}"]`).first(), words).toBeVisible();
  }
});

test("a paper is chosen by looking at it, and stays", async ({ page, consoleErrors }) => {
  await page.goto("/settings");
  for (const [name, theme] of [["Night", "night"], ["Sepia", "sepia"], ["Black", "mihrab"], ["White", "vellum"], ["Grey", "pearl"]]) {
    await page.getByRole("radio", { name, exact: true }).check({ force: true });
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  }
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "pearl");
  await expect(page.getByRole("radio", { name: "Grey", exact: true })).toBeChecked();
  expectNoConsoleErrors(consoleErrors);
});

test("a copy brings everything back, and another file changes nothing", async ({ page, context }) => {
  await seedProgress(context, { memorizedVerses: ["1:1"], bookmarks: ["2:255"] });
  await page.goto("/settings");
  const file = page.locator('input[type="file"]');
  await file.setInputFiles({ name: "other.json", mimeType: "application/json", buffer: Buffer.from('{"hello":"there"}') });
  await expect(page.getByText("That file isn’t a copy from this site, so nothing was changed.")).toBeVisible();
  expect((await readProgress(page)).memorizedVerses).toEqual(["1:1"]);

  const copy = { ...(await readProgress(page)), memorizedVerses: ["112:1", "112:2"] };
  await file.setInputFiles({ name: "copy.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(copy)) });
  await expect.poll(async () => (await readProgress(page)).memorizedVerses).toEqual(["112:1", "112:2"]);
});

test("a plan to read the whole mushaf says how many pages a day that takes", async ({ page, context }) => {
  await seedProgress(context, { settings: { lastMushafPage: 1 } });
  await page.goto("/progress");
  await page.getByRole("combobox", { name: "By when" }).selectOption({ label: "in 30 days" });
  await expect(page.getByText(/^2\d pages a day will get you there by \d+ \w+\. You’re on time\.$/)).toBeVisible();
  await page.getByRole("combobox", { name: "By when" }).selectOption({ label: "some day" });
  await expect(page.getByText(/pages a day/)).toHaveCount(0);
});

test("starting over asks first, and keeps the settings", async ({ page, context }) => {
  await seedProgress(context, { memorizedVerses: ["1:1"], settings: { theme: "sepia" } });
  await page.goto("/progress");
  await page.getByRole("button", { name: "Delete everything" }).click();
  await page.getByRole("button", { name: "Keep it" }).click();
  expect((await readProgress(page)).memorizedVerses).toEqual(["1:1"]);
  await page.getByRole("button", { name: "Delete everything" }).click();
  await page.getByRole("button", { name: "Yes, delete it" }).click();
  await expect.poll(async () => (await readProgress(page)).memorizedVerses ?? []).toEqual([]);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "sepia");
});

test("the list of surahs finds one by name, and bookmarks are kept on a page of their own", async ({ page, context }) => {
  await seedProgress(context, { bookmarks: ["2:255", "112:1"], entryTags: { "2:255": ["night"] } });
  await page.goto("/mushaf");
  await expect(async () => {
    await page.getByRole("searchbox", { name: /^A surah.s name or number$/ }).fill("yus");
    await expect(page.getByRole("main").getByRole("link", { name: /Yusuf/ })).toBeVisible({ timeout: 1000 });
    await expect(page.getByRole("main").getByRole("link", { name: /Maryam/ })).toHaveCount(0, { timeout: 1000 });
  }).toPass();
  // The way an iPhone types it.
  await page.getByRole("searchbox", { name: /^A surah.s name or number$/ }).fill("Al-A’raf");
  await expect(page.getByRole("main").getByRole("link", { name: /Al-A’raf/ })).toBeVisible();

  await page.goto("/mushaf/bookmarks");
  await expect(page.getByRole("main").getByRole("link", { name: /2:255/ }).first()).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: /112:1/ }).first()).toBeVisible();
});
