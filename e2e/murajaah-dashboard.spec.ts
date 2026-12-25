import { test, expect, seedProgress, expectNoConsoleErrors } from "./support/fixtures";
import type { BrowserContext } from "@playwright/test";

// A memorized verse with no review is new and due. One reviewed at under 21 days is recent, and
// after that it's consolidated.

const STORAGE_KEY = "tajweed-trainer-progress";

// Written after seedProgress(), with dates from the browser's own clock.
async function seedReviewDates(
  context: BrowserContext,
  spec: { recent?: string[]; consolidated?: string[]; introducedToday?: number },
): Promise<void> {
  await context.addInitScript((s) => {
    const KEY = "tajweed-trainer-progress";
    const iso = (d: Date) => d.toLocaleDateString("en-CA");
    const daysAgo = (n: number) => {
      const d = new Date();
      d.setDate(d.getDate() - n);
      return d;
    };
    const past = iso(daysAgo(5));
    const today = iso(new Date());
    const base = JSON.parse(window.localStorage.getItem(KEY) || "{}");
    const reviews: Record<string, unknown> = { ...(base.memorizationReviews || {}) };
    for (const key of s.recent ?? []) {
      reviews[key] = {
        repetitions: 3,
        easeFactor: 2.5,
        intervalDays: 7,
        nextDueDate: past,
        lastReviewedDate: past,
        timesSeen: 3,
        timesCorrect: 3,
        lapses: 0,
      };
    }
    for (const key of s.consolidated ?? []) {
      reviews[key] = {
        repetitions: 6,
        easeFactor: 2.6,
        intervalDays: 30,
        nextDueDate: past,
        lastReviewedDate: past,
        timesSeen: 6,
        timesCorrect: 6,
        lapses: 0,
      };
    }
    base.memorizationReviews = reviews;
    base.dailyNewVersesTracking = { date: today, count: s.introducedToday ?? 0 };
    window.localStorage.setItem(KEY, JSON.stringify(base));
  }, spec);
}

function dashboard(page: import("@playwright/test").Page) {
  return page.getByRole("heading", { name: "Today's revision" }).locator("xpath=..");
}

test("the uncapped due count shows on open on the dashboard and the home card", async ({
  page,
  context,
  consoleErrors,
}) => {
  await seedProgress(context, {
    memorizedVerses: ["1:1", "2:3", "2:4"],
  });
  await seedReviewDates(context, { recent: ["2:3"], consolidated: ["2:4"], introducedToday: 0 });

  await page.goto("/progress");

  const panel = dashboard(page);
  await expect(panel.getByText("due for revision")).toBeVisible();
  await expect(panel.locator("span.text-err")).toHaveText("3");

  await expect(panel.getByRole("progressbar", { name: "New: 1" })).toBeVisible();
  await expect(panel.getByRole("progressbar", { name: "Recent: 1" })).toBeVisible();
  await expect(panel.getByRole("progressbar", { name: "Consolidated: 1" })).toBeVisible();

  await page.goto("/");
  await expect(page.getByText("3 verses due for revision")).toBeVisible();

  expectNoConsoleErrors(consoleErrors);
});

test("every due recent and consolidated verse is surfaced with no cap", async ({
  page,
  context,
  consoleErrors,
}) => {
  // More than the five new verses allowed a day, but none of these are new.
  const recent = ["2:3", "2:4", "2:5", "2:6"];
  const consolidated = ["2:8", "2:14", "2:27"];
  await seedProgress(context, {
    memorizedVerses: [...recent, ...consolidated],
  });
  await seedReviewDates(context, { recent, consolidated, introducedToday: 0 });

  await page.goto("/progress");

  const panel = dashboard(page);
  await expect(panel.locator("span.text-err")).toHaveText("7");
  await expect(panel.getByRole("progressbar", { name: "Recent: 4" })).toBeVisible();
  await expect(panel.getByRole("progressbar", { name: "Consolidated: 3" })).toBeVisible();
  await expect(panel.getByRole("progressbar", { name: "New: 0" })).toBeVisible();
  await expect(panel.getByText("Introducing 0 new today")).toBeVisible();

  expectNoConsoleErrors(consoleErrors);
});

test("the NEW tail caps at the default 5 in the composed recall session", async ({
  page,
  context,
  consoleErrors,
}) => {
  const newVerses = ["1:1", "1:2", "1:3", "1:4", "1:5", "1:6", "1:7"];
  await seedProgress(context, { memorizedVerses: newVerses });
  await seedReviewDates(context, { introducedToday: 0 });

  await page.goto("/progress");

  const panel = dashboard(page);
  await expect(panel.locator("span.text-err")).toHaveText("7");
  await expect(panel.getByRole("progressbar", { name: "New: 7" })).toBeVisible();
  await expect(panel.getByText("Introducing 5 new today")).toBeVisible();
  await expect(panel.getByText("0 of 5 new introduced today")).toBeVisible();

  // Five verses and it's over, though seven are due.
  const start = page.getByRole("button", { name: "Start Review" });
  await expect(start).toBeVisible();
  await start.click();

  const region = page.getByRole("region", { name: "Review memorized verses" });
  await expect(region).toBeVisible();
  for (let i = 0; i < 5; i++) {
    await region.getByRole("button", { name: "Reveal" }).click();
    await region.getByRole("button", { name: /^Good\b/ }).click();
  }
  await expect(page.getByRole("heading", { name: "Quiz Complete" })).toBeVisible();

  expectNoConsoleErrors(consoleErrors);
});

test("when the daily new cap is spent, the CTA does not dead-end on an empty session", async ({
  page,
  context,
  consoleErrors,
}) => {
  // Today's five new verses are used up, so eight are due and there's nothing to start.
  const newVerses = ["1:1", "1:2", "1:3", "1:4", "1:5", "1:6", "1:7", "2:1"];
  await seedProgress(context, { memorizedVerses: newVerses });
  await seedReviewDates(context, { introducedToday: 5 });

  await page.goto("/progress");

  const panel = dashboard(page);
  await expect(panel.locator("span.text-err")).toHaveText("8");
  await expect(panel.getByText("Introducing 0 new today")).toBeVisible();
  await expect(panel.getByRole("button", { name: "Begin today's revision" })).toHaveCount(0);
  await expect(panel.getByText(/Today's new verses are done/)).toBeVisible();

  await expect(page.getByRole("button", { name: "Start Review" })).toHaveCount(0);

  await page.goto("/");
  await expect(page.getByText(/verses due for revision/)).toHaveCount(0);

  expectNoConsoleErrors(consoleErrors);
});

test("the due count and dashboard work with notification permission never granted", async ({
  page,
  context,
  consoleErrors,
}) => {
  await seedProgress(context, { memorizedVerses: ["1:1", "1:2", "1:3"] });
  await seedReviewDates(context, { introducedToday: 0 });

  await page.goto("/progress");

  const permission = await page.evaluate(() =>
    typeof Notification !== "undefined" ? Notification.permission : "unsupported",
  );
  expect(permission).not.toBe("granted");

  const panel = dashboard(page);
  await expect(panel.getByRole("heading", { name: "Today's revision" })).toBeVisible();
  await expect(panel.locator("span.text-err")).toHaveText("3");

  // The reminder switch is only for the installed app.
  await page.goto("/settings");
  await expect(page.getByRole("checkbox", { name: "Revision reminders" })).toHaveCount(0);

  expectNoConsoleErrors(consoleErrors);
});
