import { test, expect, seedProgress, expectNoConsoleErrors } from "./support/fixtures";
import type { BrowserContext, Locator, Page } from "@playwright/test";
import { readFileSync } from "node:fs";

const STORAGE_KEY = "tajweed-trainer-progress";

function readProgress(page: Page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) || "{}"), STORAGE_KEY);
}

function today(page: Page): Promise<string> {
  return page.evaluate(() => new Date().toLocaleDateString("en-CA"));
}

// seedProgress() writes on every load, so put back what the app saved before leaving the page.
async function preserveAcrossNavigation(page: Page, context: BrowserContext): Promise<void> {
  const persisted = await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);
  await context.addInitScript(
    ([key, value]) => {
      if (value !== null) window.localStorage.setItem(key, value);
    },
    [STORAGE_KEY, persisted] as const,
  );
}

async function runningTotal(region: Locator): Promise<number> {
  const txt = await region.getByText(/Total for this verse:/).innerText();
  const m = txt.match(/(\d+)/);
  return m ? Number(m[1]) : NaN;
}

test("a tikrar session's reps add to a seeded prior-day total and persist across a reload", async ({
  page,
  context,
  consoleErrors,
}) => {
  // Seven repetitions from yesterday.
  await seedProgress(context, { memorizedVerses: ["2:3", "2:4", "2:5"] });
  await context.addInitScript(() => {
    const KEY = "tajweed-trainer-progress";
    const iso = (d: Date) => d.toLocaleDateString("en-CA");
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const base = JSON.parse(window.localStorage.getItem(KEY) || "{}");
    base.tikrarLog = { "2:3": { reps: 7, lastRepDate: iso(yesterday) } };
    window.localStorage.setItem(KEY, JSON.stringify(base));
  });

  await page.goto("/progress");

  await expect(page.getByRole("heading", { name: "Repeat a verse" })).toBeVisible();

  // At one repetition the audio counts nothing by itself, so every count here is a tap.
  await page.getByLabel("Pick a verse to repeat").selectOption("2:3");
  const fewer = page.getByRole("button", { name: "Fewer repetitions" });
  for (let i = 0; i < 4; i++) await fewer.click(); // 5 -> 1
  await page.getByRole("button", { name: "Start repeating" }).click();

  const region = page.getByRole("region", { name: "Repeat a verse" });
  await expect(region).toBeVisible();

  const countRep = region.getByRole("button", { name: "Count a repetition" });
  for (let i = 0; i < 3; i++) await countRep.click();
  const total = await runningTotal(region);
  expect(total).toBeGreaterThanOrEqual(10);

  await region.getByRole("button", { name: "Finish session" }).click();
  const day = await today(page);
  await expect
    .poll(async () => (await readProgress(page)).tikrarLog?.["2:3"]?.reps)
    .toBe(total);
  expect((await readProgress(page)).tikrarLog?.["2:3"]?.lastRepDate).toBe(day);

  await preserveAcrossNavigation(page, context);
  await page.reload();
  expect((await readProgress(page)).tikrarLog?.["2:3"]?.reps).toBe(total);

  await expect(page.getByRole("heading", { name: "Repeat a verse" })).toBeVisible();
  await page.getByLabel("Pick a verse to repeat").selectOption("2:3");
  await page.getByRole("button", { name: "Start repeating" }).click();
  const reopened = page.getByRole("region", { name: "Repeat a verse" });
  await expect(reopened).toBeVisible();
  expect(await runningTotal(reopened)).toBeGreaterThanOrEqual(total);

  expectNoConsoleErrors(consoleErrors);
});

test("a timed no-peek exam hides the verse until self-marked and logs the exact percent", async ({
  page,
  context,
  consoleErrors,
}) => {
  await seedProgress(context, { memorizedVerses: ["1:1", "1:2", "1:3"] });

  await page.goto("/progress");

  await expect(page.getByRole("heading", { name: "Timed recall exam" })).toBeVisible();
  await page.getByLabel("Choose a surah").selectOption("1");
  await expect(page.getByText("3 memorized verses in this scope")).toBeVisible();
  await page.getByRole("button", { name: "Start the exam" }).click();

  const region = page.getByRole("region", { name: "Timed recall exam" });
  await expect(region).toBeVisible();

  // There's no looking before you answer.
  await expect(region.getByRole("button", { name: "Reveal the verse" })).toHaveCount(0);
  await expect(region.getByRole("button", { name: "I recalled it" })).toBeVisible();
  await expect(region.getByRole("button", { name: "I missed it" })).toBeVisible();

  await region.getByRole("button", { name: "I recalled it" }).click();
  await expect(region.getByRole("button", { name: "Reveal the verse" })).toBeVisible();
  await region.getByRole("button", { name: "Reveal the verse" }).click();
  await expect(region.getByRole("button", { name: "Reveal the verse" })).toHaveCount(0);
  await region.getByRole("button", { name: "Next" }).click();

  await region.getByRole("button", { name: "I recalled it" }).click();
  await region.getByRole("button", { name: "Next" }).click();
  await region.getByRole("button", { name: "I missed it" }).click();
  await region.getByRole("button", { name: "Next" }).click();

  await expect(region.getByText("You recalled 67%")).toBeVisible();
  await expect(region.getByRole("heading", { name: "Recent attempts" })).toBeVisible();
  const attempt = region.getByRole("listitem").filter({ hasText: "67%" });
  await expect(attempt).toBeVisible();
  await expect(attempt).toContainText("Al-Fatihah");

  const log = (await readProgress(page)).examLog;
  expect(log?.[0]?.percent).toBe(67);
  expect(log?.[0]?.total).toBe(3);
  expect(log?.[0]?.scope).toBe("Al-Fatihah");

  await preserveAcrossNavigation(page, context);
  await page.reload();
  expect((await readProgress(page)).examLog?.[0]?.percent).toBe(67);

  expectNoConsoleErrors(consoleErrors);
});

test("the journal shows today's goals and tallies and rides the exported backup", async ({
  page,
  context,
  consoleErrors,
}) => {
  await seedProgress(context, { memorizedVerses: ["1:1", "1:2", "1:3"] });

  await page.goto("/progress");

  const journal = page.getByRole("region", { name: "Session journal" });
  await expect(journal).toBeVisible();
  await journal.getByLabel("Memorize goal").fill("5");
  await journal.getByLabel("Revise goal").fill("3");
  await journal.getByRole("button", { name: "Save goals" }).click();
  await expect(journal.getByText("Today: 0/5 memorized, 0/3 revised")).toBeVisible();

  await page.getByRole("button", { name: "Add memorized verses" }).click();
  await page.getByLabel("Whole surah").selectOption("112"); // Al-Ikhlas, 4 new verses
  await page.getByRole("button", { name: "Mark 4 verses" }).click();
  await expect(journal.getByText("Today: 4/5 memorized, 0/3 revised")).toBeVisible();

  await page.getByRole("button", { name: "Start Review" }).click();
  const review = page.getByRole("region", { name: "Review memorized verses" });
  await expect(review).toBeVisible();
  await review.getByRole("button", { name: "Reveal" }).click();
  await review.getByRole("button", { name: /^Good\b/ }).click();
  await expect(journal.getByText("Today: 4/5 memorized, 1/3 revised")).toBeVisible();

  const day = await today(page);
  const entry = (await readProgress(page)).sessionJournal?.[day];
  expect(entry).toEqual({ memorizeGoal: 5, reviseGoal: 3, memorized: 4, revised: 1 });

  await preserveAcrossNavigation(page, context);
  await page.goto("/settings");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Export backup" }).click(),
  ]);
  const backup = JSON.parse(readFileSync(await download.path(), "utf-8"));
  expect(backup.sessionJournal?.[day]).toEqual({
    memorizeGoal: 5,
    reviseGoal: 3,
    memorized: 4,
    revised: 1,
  });

  expectNoConsoleErrors(consoleErrors);
});
