import { day, expect, expectNoConsoleErrors, seedProgress, test } from "./support/fixtures";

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
  "/memorize",
  "/memorize/revise",
  "/memorize/joins",
  "/memorize/pieces",
  "/memorize/writing",
  "/memorize/repeat",
  "/memorize/test",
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
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Abdalla Eldoumani" })).toHaveAttribute("href", "https://abdallaeldoumani.com");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    expectNoConsoleErrors(consoleErrors);
  });
}

// The body clips what's too wide, so a width alone wouldn't show it.
for (const language of ["en", "ar"]) {
  test(`nothing sticks out of a phone 320 px wide (${language})`, async ({ page, context }) => {
    test.slow();
    await seedProgress(context, { settings: { language }, memorizedVerses: ["1:1", "1:2", "1:3"], lastRead: { verseKey: "2:6", page: 3, ts: "2026-12-01T10:00:00.000Z" } });
    await page.setViewportSize({ width: 320, height: 700 });
    for (const path of PAGES) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      const out = await page.evaluate(() => {
        const wide = document.documentElement.clientWidth;
        // A drawing cuts off its own edges.
        const seen = (el: Element) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !el.closest(".sr-only, .skip-link, .overflow-x-auto") && !(el as SVGElement).ownerSVGElement;
        return [...document.querySelectorAll("body *")]
          .filter(seen)
          .map((el) => [el, el.getBoundingClientRect()] as const)
          .filter(([, { left, right, width }]) => width > 1 && (left < -1 || right > wide + 1))
          .map(([el]) => `${el.tagName} ${el.className} ${el.textContent?.slice(0, 30)}`);
      });
      expect(out, path).toEqual([]);
    }
  });
}

test("a page that isn't there says so and leads to the search", async ({ page }) => {
  const response = await page.goto("/practice/nothing");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("There’s no page here");
  await page.getByRole("main").getByRole("link", { name: "search" }).click();
  await expect(page).toHaveURL(/\/search$/);
});

test("the skip link goes past the menu", async ({ page }) => {
  await page.goto("/learn/madd");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.locator("#content")).toBeFocused();
});

test("where somebody stopped only shows once there is such a place", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "The nine lessons" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Where you stopped" })).toHaveCount(0);
});

test("a run of days shows until it's broken", async ({ page, context }) => {
  await seedProgress(context, { streaks: { currentStreak: 3, longestStreak: 3, lastPracticeDate: day(-1) } });
  await page.goto("/");
  await expect(page.getByText("You’ve practised for 3 days without a break.")).toBeVisible();
});

test("a run that was broken since is over", async ({ page, context }) => {
  await seedProgress(context, { streaks: { currentStreak: 3, longestStreak: 3, lastPracticeDate: day(-2) }, lastRead: { verseKey: "2:6", page: 3, ts: "2026-12-01T10:00:00.000Z" } });
  await page.goto("/");
  await expect(page.getByText("You were on page 3 of the mushaf.")).toBeVisible();
  await expect(page.getByText(/without a break/)).toHaveCount(0);
});
