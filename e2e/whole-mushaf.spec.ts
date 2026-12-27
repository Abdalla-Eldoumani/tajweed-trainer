import { expect, expectNoConsoleErrors, readProgress, review, seedProgress, test } from "./support/fixtures";
import type { Page } from "@playwright/test";

// Each verse is on a page of its own. 1:1 was gone over today, 78:1 is overdue, and 2:255 and 36:1 went wrong
// six and three times.
const SEEDS = {
  memorizedVerses: ["1:1", "2:255", "36:1", "78:1"],
  memorizationReviews: {
    "1:1": review(30, { every: 30, ago: 0, seen: 4, right: 4 }),
    "78:1": review(-5, { every: 15, ago: 20 }),
    "2:255": review(-2, { every: 1, ago: 3, seen: 5, right: 2, lapses: 3 }),
    "36:1": review(-1, { every: 3, ago: 4, seen: 3, right: 1, lapses: 1 }),
  },
};

const map = (page: Page) => page.getByRole("slider");
const show = (page: Page, what: string) => page.getByRole("combobox", { name: "What the map shows" }).selectOption({ label: what });
const by = (page: Page, part: string) => page.getByRole("combobox", { name: "How the list is split" }).selectOption({ label: part });
const row = (page: Page, name: string) => page.getByRole("main").getByRole("listitem").filter({ has: page.getByRole("link", { name: new RegExp(`^${name}\\b`) }) });

test("somebody who knows nothing yet sees the whole mushaf, page by page", async ({ page, consoleErrors }) => {
  await page.goto("/memorize");
  await expect(map(page)).toHaveAttribute("aria-valuetext", "Page 1, Al-Fatihah. You don’t know any of it yet.");
  await map(page).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(map(page)).toHaveAttribute("aria-valuetext", /^Page 2, Al-Baqarah\./);
  await page.keyboard.press("End");
  await expect(map(page)).toHaveAttribute("aria-valuenow", "604");
  expectNoConsoleErrors(consoleErrors);
});

test("all of al-Fatihah shows as a page that's known and as part of its hizb and its quarter", async ({ page, context, consoleErrors }) => {
  await seedProgress(context, { memorizedVerses: ["1:1", "1:2", "1:3", "1:4", "1:5", "1:6", "1:7"] });
  await page.goto("/memorize");
  await expect(page.getByText("You know 7 verses by heart")).toBeVisible();
  await expect(map(page)).toHaveAttribute("aria-valuetext", "Page 1, Al-Fatihah. You know all of it.");
  await expect(row(page, "Al-Fatihah")).toContainText("all 7 verses");
  await by(page, "hizb");
  await expect(row(page, "Hizb 1")).toContainText(/^Hizb 17 of \d+ verses$/);
  await by(page, "quarter of a hizb");
  await expect(row(page, "Hizb 1, quarter 1")).toContainText(/7 of \d+ verses$/);
  expectNoConsoleErrors(consoleErrors);
});

test("a verse gone over today is fresh, and one that's overdue is on the list", async ({ page, context, consoleErrors }) => {
  await seedProgress(context, SEEDS);
  await page.goto("/memorize");
  await show(page, "when I last went over it");
  await expect(map(page)).toHaveAttribute("aria-valuetext", /^Page 1, Al-Fatihah\. You last went over it on \d+ \w+\.$/);
  await by(page, "juz");
  await expect(row(page, "Juz 30")).toContainText("1 verse due");
  await expect(row(page, "Juz 1")).toHaveCount(0);
  await page.getByRole("button", { name: "Show the others too" }).click();
  await expect(row(page, "Juz 1")).toContainText("nothing due");
  expectNoConsoleErrors(consoleErrors);
});

test("mistakes are counted by surah, juz and page, the worst first", async ({ page, context, consoleErrors }) => {
  await seedProgress(context, SEEDS);
  await page.goto("/memorize");
  await show(page, "where I make mistakes");
  const rows = page.getByRole("main").locator("ul").last().getByRole("listitem");
  await expect(rows).toHaveText(["Al-Baqarah6 mistakes", "Ya-Sin3 mistakes"]);
  await by(page, "juz");
  await expect(rows).toHaveText(["Juz 36 mistakes", "Juz 223 mistakes"]);
  await by(page, "page");
  await expect(rows).toHaveText(["Page 426 mistakes", "Page 4403 mistakes"]);
  expectNoConsoleErrors(consoleErrors);
});

test("verses are added in one sentence and taken back again", async ({ page }) => {
  await page.goto("/memorize");
  await page.getByRole("combobox", { name: "How much" }).selectOption({ label: "all of juz" });
  await page.getByRole("combobox", { name: "Juz", exact: true }).selectOption({ label: "30" });
  await expect(page.getByText("That adds 564 verses.")).toBeVisible();
  await page.getByRole("button", { name: "Add them" }).click();
  await expect(page.getByText("Added 564 verses.")).toBeVisible();
  expect((await readProgress(page)).memorizedVerses).toHaveLength(564);

  // A whole juz gets its picture.
  await expect(page.getByRole("img", { name: "Juz 30, known by heart, all 564 verses" })).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save the picture" }).click()]);
  expect(download.suggestedFilename()).toBe("tajweed-juz-30.png");

  await page.getByRole("button", { name: "Undo" }).click();
  expect((await readProgress(page)).memorizedVerses).toEqual([]);
});

test("a page of the drawing opens in the mushaf", async ({ page }) => {
  await page.goto("/memorize");
  await map(page).focus();
  for (let i = 0; i < 2; i++) await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/mushaf\/page\/3$/);
});
