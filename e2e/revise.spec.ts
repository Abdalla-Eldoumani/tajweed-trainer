import { expect, expectNoConsoleErrors, readProgress, seedProgress, test } from "./support/fixtures";
import type { Page } from "@playwright/test";

const FOUR = ["1:1", "1:2", "1:3", "1:4"];
const place = async (page: Page) => (await page.getByText(/^Al-Fatihah \d+:\d+$/).first().innerText()).trim().split(" ")[1];
const covered = (page: Page) => page.locator(".q-covered");
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });
const grade = (page: Page, name: string) => page.getByRole("list", { name: "How did it go?" }).getByRole("button", { name: new RegExp(`^(\\d )?${name}`) });

test.beforeEach(({ context }) => seedProgress(context, { memorizedVerses: FOUR, settings: { peekBudget: 3 } }));

test("a verse is recited, looked at and graded, and comes back another day", async ({ page, consoleErrors }) => {
  await page.goto("/memorize/revise");
  await expect(page.getByText("1 of 4")).toBeVisible();
  // The first word is there to start from.
  await expect(covered(page)).toHaveCount(3);

  await button(page, "Show the verse").click();
  await expect(covered(page)).toHaveCount(0);
  for (const name of ["Forgot it", "Hard", "Good", "Easy"]) await expect(grade(page, name)).toBeVisible();
  await grade(page, "Good").click();

  await expect(page.getByText("2 of 4")).toBeVisible();
  const { memorizationReviews } = await readProgress(page);
  expect(Object.keys(memorizationReviews)).toEqual(["1:1"]);
  expect(memorizationReviews["1:1"].nextDueDate > memorizationReviews["1:1"].lastReviewedDate).toBe(true);
  expectNoConsoleErrors(consoleErrors);
});

test("by ear the words stay hidden and the verse plays by itself", async ({ page, consoleErrors }) => {
  await page.goto("/memorize/revise");
  await page.getByRole("checkbox", { name: "Play each verse and keep the words hidden" }).check();
  await expect(covered(page)).toHaveCount(4);
  await expect(page.getByRole("region", { name: "Player" })).toBeVisible();
  await expect(grade(page, "Good")).toHaveCount(0);
  await button(page, "Show the verse").click();
  await expect(covered(page)).toHaveCount(0);
  await expect(grade(page, "Good")).toBeVisible();
  expectNoConsoleErrors(consoleErrors);
});

test("a hint shows one more word, is spent on its verse, and runs out", async ({ page, consoleErrors }) => {
  await page.goto("/memorize/revise");
  const hint = button(page, "One more word");
  for (let i = 1; i <= 3; i++) {
    await expect(covered(page).first()).toBeAttached();
    const key = await place(page);
    const before = await covered(page).count();
    await hint.click();
    await expect(covered(page)).toHaveCount(before - 1);
    await expect.poll(async () => (await readProgress(page)).sessionPeekUsed?.[key]).toBe(1);
    // Another word of the same verse costs nothing.
    if (before > 2) await hint.click();
    expect(Object.keys((await readProgress(page)).sessionPeekUsed)).toHaveLength(i);
    // The hint for the last word shows the whole verse.
    if (before > 1) await button(page, "Show the verse").click();
    await grade(page, "Hard").click();
  }
  await expect(page.getByText("No hints left.")).toBeVisible();
  await expect(hint).toBeDisabled();
  expectNoConsoleErrors(consoleErrors);
});

test("after a hint it can't be better than hard, by hand or by key", async ({ page, consoleErrors }) => {
  await page.goto("/memorize/revise");
  const first = await place(page);
  await button(page, "One more word").click();
  await button(page, "Show the verse").click();

  await expect(page.getByText("You took a hint, so it can’t be better than Hard.")).toBeVisible();
  await expect(grade(page, "Good")).toHaveAttribute("aria-disabled", "true");
  await expect(grade(page, "Easy")).toHaveAttribute("aria-disabled", "true");
  await expect(grade(page, "Hard")).toBeFocused();

  // 3 and 4 are good and easy, which are off for this verse.
  await page.keyboard.press("3");
  await page.keyboard.press("4");
  await grade(page, "Good").click({ force: true });
  expect(await place(page)).toBe(first);

  await page.keyboard.press("2");
  await expect(page.getByText("2 of 4")).toBeVisible();
  expect((await readProgress(page)).memorizationReviews[first].timesCorrect).toBeLessThanOrEqual(1);
  expectNoConsoleErrors(consoleErrors);
});

test("a reload keeps the hint spent, and only the end of the round gives the hints back", async ({ page, consoleErrors }) => {
  await page.goto("/memorize/revise");
  await button(page, "One more word").click();
  await expect(page.getByText("You have hints left for 2 verses.")).toBeVisible();

  await page.reload();
  await expect(page.getByText("You have hints left for 2 verses.")).toBeVisible();
  await button(page, "Show the verse").click();
  await expect(grade(page, "Good")).toHaveAttribute("aria-disabled", "true");
  await grade(page, "Hard").click();
  for (let i = 0; i < 3; i++) {
    await button(page, "Show the verse").click();
    await page.keyboard.press("3");
  }
  await expect(page.getByText("You went over 4 verses.")).toBeVisible();
  await expect.poll(async () => (await readProgress(page)).sessionPeekUsed).toEqual({});
  expectNoConsoleErrors(consoleErrors);
});

test("the ones that were forgotten are there at the end to go over again", async ({ page }) => {
  await page.goto("/memorize/revise");
  for (let i = 0; i < 4; i++) {
    await button(page, "Show the verse").click();
    await page.keyboard.press(i === 1 ? "1" : "3");
  }
  const again = page.locator("section").filter({ has: page.getByRole("heading", { name: /^These didn/ }) });
  await expect(again.locator(".q-verse")).toHaveCount(1);
  await expect(again).toContainText("1:2");
  await button(page, "Go over those again").click();
  await expect(page.getByText("1 of 1")).toBeVisible();
  expect(await place(page)).toBe("1:2");
});

test("what's gone over is read by the reciter chosen for that", async ({ page, context }) => {
  // Two reciters, so the request shows which one was asked for.
  await context.addInitScript(() => {
    const key = "tajweed-trainer-progress";
    const own = JSON.parse(localStorage.getItem(key)!);
    localStorage.setItem(key, JSON.stringify({ ...own, settings: { ...own.settings, reciter: "12", revisionReciter: "7" } }));
  });
  const asked = new Set<string>();
  page.on("request", (request) => {
    const reciter = request.url().match(/\/recitations\/([^/]+)\/by_ayah\//)?.[1];
    if (reciter) asked.add(reciter);
  });
  await page.goto("/memorize/revise");
  await button(page, "Play the verse").click();
  await expect.poll(() => [...asked]).toEqual(["7"]);
});
