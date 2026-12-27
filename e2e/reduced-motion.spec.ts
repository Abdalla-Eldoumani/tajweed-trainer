import { expect, expectNoConsoleErrors, test } from "./support/fixtures";

const motionOf = async (page: import("@playwright/test").Page) => {
  await page.goto("/mushaf/page/1");
  const sheet = page.getByRole("dialog", { name: "Jump to" });
  await expect(async () => {
    await page.getByRole("button", { name: "Jump to" }).click({ timeout: 1000 });
    await expect(sheet).toBeVisible({ timeout: 1000 });
  }).toPass();
  return sheet.evaluate((el) => {
    const { animationDuration, transitionProperty, transitionDuration } = getComputedStyle(el.querySelector("button") ?? el);
    return { sheet: parseFloat(getComputedStyle(el).animationDuration), button: animationDuration, moves: transitionProperty !== "none" && parseFloat(transitionDuration) > 0 };
  });
};

test("nothing moves for somebody who asked for that", async ({ page, consoleErrors }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { sheet, moves } = await motionOf(page);
  expect(sheet).toBeLessThan(0.001);
  expect(moves).toBe(false);
  expectNoConsoleErrors(consoleErrors);
});

test("a sheet comes up for everybody else", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  expect((await motionOf(page)).sheet).toBeGreaterThan(0.1);
});
