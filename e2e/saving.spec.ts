import { test, expect, seedProgress } from "./support/fixtures";

test("a browser that can't save says so", async ({ page, context }) => {
  await context.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
  });
  await page.goto("/learn/madd");
  await page.getByRole("button", { name: "Mark as Complete" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Your progress isn't being saved." })).toBeVisible();
});

test.describe("at seven in the evening in Calgary", () => {
  test.use({ timezoneId: "America/Edmonton" });

  test("tomorrow's reviews aren't due yet", async ({ page, context }) => {
    // It's already the 11th in Greenwich.
    await page.clock.setFixedTime(new Date("2026-12-10T19:00:00-07:00"));
    const review = { box: 1, lastSeenDate: "2026-12-10", timesSeen: 1, timesCorrect: 1 };
    await seedProgress(context, {
      reviews: {
        "madd-easy-letters-count": { ...review, nextDueDate: "2026-12-11" },
        "madd-easy-alif-condition": { ...review, nextDueDate: "2026-12-10" },
      },
    });
    await page.goto("/progress");
    const madd = page.locator("div", { has: page.getByRole("heading", { name: "Rule mastery" }) }).last();
    await expect(madd.getByText("1 due")).toBeVisible();
  });
});
