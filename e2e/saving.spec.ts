import { expect, seedProgress, test } from "./support/fixtures";

test("a browser that can't save says so", async ({ page, context }) => {
  await context.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
  });
  await page.goto("/learn/madd");
  await page.getByRole("button", { name: "Mark as finished" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Your progress isn’t being saved." })).toBeVisible();
});

test.describe("at seven in the evening in Calgary", () => {
  test.use({ timezoneId: "America/Edmonton" });

  test("tomorrow's questions aren't due yet", async ({ page, context }) => {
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
    await expect(page.getByRole("listitem").filter({ hasText: "Madd" })).toContainText("1 question to go over");
    await page.goto("/practice");
    await expect(page.getByText("1 question to go over today.")).toBeVisible();
  });
});
