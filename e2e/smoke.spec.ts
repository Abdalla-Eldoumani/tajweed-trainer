import { test, expect, seedProgress, expectNoConsoleErrors } from "./support/fixtures";

const PAGES = [
  "/",
  "/learn",
  "/learn/makharij",
  "/learn/noon-sakinah",
  "/learn/meem-sakinah",
  "/learn/ghunnah",
  "/learn/qalqalah",
  "/learn/madd",
  "/learn/laam-raa",
  "/learn/tafkheem-tarqeeq",
  "/learn/waqf",
  "/practice",
  "/practice/mixed",
  "/practice/review",
  "/practice/madd",
  "/mushaf",
  "/mushaf/bookmarks",
  "/mushaf/page/1",
  "/progress",
  "/search",
  "/settings",
];

for (const path of PAGES) {
  test(`${path} opens with a heading and nothing in the way`, async ({ page, consoleErrors }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.locator('[role="dialog"]:not([inert], [inert] *)')).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Abdalla Eldoumani" })).toHaveAttribute("href", "https://abdallaeldoumani.com");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expectNoConsoleErrors(consoleErrors);
  });
}

test("an unknown quiz is a 404", async ({ page }) => {
  const response = await page.goto("/practice/nothing");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page Not Found");
});

test("the skip link goes past the menu", async ({ page }) => {
  await page.goto("/learn/madd");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.locator("#content")).toBeFocused();
});

test("the streak only shows once there is one", async ({ page, context }) => {
  const streak = page.getByRole("heading", { name: "Practice Streak" });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(streak).toHaveCount(0);

  const today = new Date().toLocaleDateString("en-CA");
  await seedProgress(context, { streaks: { currentStreak: 3, longestStreak: 3, lastPracticeDate: today } });
  await page.goto("/");
  await expect(streak).toBeVisible();
});
