import { test, expect, seedProgress, expectNoConsoleErrors } from "./support/fixtures";
import type { BrowserContext } from "@playwright/test";

// Each verse is in a surah, a juz and a page of its own. 1:1 was recalled today, 78:1 is overdue,
// and 2:255 and 36:1 have been failed 6 and 3 times.

const MEMORIZED = ["1:1", "78:1", "2:255", "36:1"];

// Written after seedProgress(), with dates from the browser's own clock.
async function seedStrength(context: BrowserContext): Promise<void> {
  await seedProgress(context, { memorizedVerses: MEMORIZED });

  await context.addInitScript(() => {
    const KEY = "tajweed-trainer-progress";
    const iso = (d: Date) => d.toLocaleDateString("en-CA");
    const shift = (n: number) => {
      const d = new Date();
      d.setDate(d.getDate() + n);
      return iso(d);
    };
    const today = iso(new Date());
    const base = JSON.parse(window.localStorage.getItem(KEY) || "{}");
    const reviews: Record<string, unknown> = { ...(base.memorizationReviews || {}) };

    reviews["1:1"] = {
      repetitions: 4, easeFactor: 2.6, intervalDays: 30,
      nextDueDate: shift(30), lastReviewedDate: today,
      timesSeen: 4, timesCorrect: 4, lapses: 0,
    };
    reviews["78:1"] = {
      repetitions: 3, easeFactor: 2.4, intervalDays: 15,
      nextDueDate: shift(-5), lastReviewedDate: shift(-20),
      timesSeen: 3, timesCorrect: 3, lapses: 0,
    };
    reviews["2:255"] = {
      repetitions: 1, easeFactor: 1.9, intervalDays: 1,
      nextDueDate: shift(-2), lastReviewedDate: shift(-3),
      timesSeen: 5, timesCorrect: 2, lapses: 3,
    };
    reviews["36:1"] = {
      repetitions: 2, easeFactor: 2.1, intervalDays: 3,
      nextDueDate: shift(-1), lastReviewedDate: shift(-4),
      timesSeen: 3, timesCorrect: 1, lapses: 1,
    };

    base.memorizationReviews = reviews;
    base.memorizationStreak = { currentStreak: 4, longestStreak: 9, lastRevisionDate: today };
    window.localStorage.setItem(KEY, JSON.stringify(base));
  });
}

test("a freshly recalled scope reads FRESH and an overdue one reads OVERDUE", async ({
  page,
  context,
  consoleErrors,
}) => {
  await seedStrength(context);
  await page.goto("/progress");

  const freshness = page.getByRole("region", { name: "Freshness" });
  await expect(freshness).toBeVisible();

  await expect(
    freshness.getByRole("img", { name: "Juz 1: Fresh, 1 memorized", exact: true }),
  ).toBeVisible();
  await expect(
    freshness.getByRole("img", { name: "Juz 30: Overdue, 1 memorized", exact: true }),
  ).toBeVisible();

  expectNoConsoleErrors(consoleErrors);
});

test("the error heatmap surfaces lapsed verses by juz, surah, and page", async ({
  page,
  context,
  consoleErrors,
}) => {
  await seedStrength(context);
  await page.goto("/progress");

  const errors = page.getByRole("region", { name: "Recall errors" });
  await expect(errors).toBeVisible();

  await expect(errors.getByRole("heading", { name: "Errors by juz" })).toBeVisible();
  await expect(
    errors.getByRole("img", { name: "3: 6 recall errors across 1 memorized verses", exact: true }),
  ).toBeVisible();
  await expect(
    errors.getByRole("img", { name: "22: 3 recall errors across 1 memorized verses", exact: true }),
  ).toBeVisible();

  await expect(errors.getByRole("heading", { name: "Errors by surah" })).toBeVisible();
  await expect(
    errors.getByRole("img", {
      name: "Al-Baqarah: 6 recall errors across 1 memorized verses",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    errors.getByRole("img", {
      name: "Ya-Sin: 3 recall errors across 1 memorized verses",
      exact: true,
    }),
  ).toBeVisible();

  await expect(errors.getByRole("heading", { name: "Errors by page" })).toBeVisible();
  await expect(
    errors.getByRole("img", { name: /^Page \d+: 6 recall errors across 1 memorized verses$/ }),
  ).toBeVisible();
  await expect(
    errors.getByRole("img", { name: /^Page \d+: 3 recall errors across 1 memorized verses$/ }),
  ).toBeVisible();

  // Overdue isn't the same as failed.
  await expect(errors.getByText("Al-Fatihah")).toHaveCount(0);
  await expect(errors.getByRole("img", { name: /^30: \d+ recall errors/ })).toHaveCount(0);

  expectNoConsoleErrors(consoleErrors);
});

test("the revision streak renders its own figures, distinct from the practice streak", async ({
  page,
  context,
  consoleErrors,
}) => {
  await seedStrength(context);
  await page.goto("/progress");

  const revision = page
    .getByRole("heading", { name: "Revision streak", exact: true })
    .locator("xpath=..");
  await expect(revision).toBeVisible();
  await expect(revision).toContainText("4");
  await expect(revision).toContainText("9");

  const practice = page.getByRole("heading", { name: "Streak", exact: true }).locator("xpath=..");
  await expect(practice).toBeVisible();
  await expect(practice).not.toContainText("4");
  await expect(practice).not.toContainText("9");

  await expect(page.getByRole("heading", { name: "Revision streak", exact: true })).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Streak", exact: true })).toHaveCount(1);

  expectNoConsoleErrors(consoleErrors);
});
