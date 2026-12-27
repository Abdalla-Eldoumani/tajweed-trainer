import { expect, expectNoConsoleErrors, readProgress, seedProgress, test } from "./support/fixtures";

test("one verse is there, and the one after it is recited and graded", async ({ page, context, consoleErrors }) => {
  await seedProgress(context, { memorizedVerses: ["1:1", "1:2"] });
  await page.goto("/memorize/joins");

  await expect(page.getByText("1 of 1")).toBeVisible();
  await expect(page.getByText("Al-Fatihah 1:1", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What comes next?" })).toBeVisible();
  // It doesn't give away which verse it is before it's shown.
  await expect(page.getByText("Al-Fatihah 1:2", { exact: true })).toHaveCount(0);
  await expect(page.locator(".q-covered")).toHaveCount(4);

  await page.getByRole("button", { name: "Show the verse" }).click();
  await expect(page.getByText("Al-Fatihah 1:2", { exact: true })).toBeVisible();
  await page.keyboard.press("3");
  await expect(page.getByText("You went over 1 verse.")).toBeVisible();
  // Only the verse that was recited is graded, not the one that was there.
  expect(Object.keys((await readProgress(page)).memorizationReviews)).toEqual(["1:2"]);
  expectNoConsoleErrors(consoleErrors);
});

test("a verse that isn't known is never asked for", async ({ page, context }) => {
  await seedProgress(context, { memorizedVerses: ["1:1", "1:4"] });
  await page.goto("/memorize/joins");
  await expect(page.getByText("You don’t know a verse in such a place yet.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Show the verse" })).toHaveCount(0);
});

test("the turn of a page can be practised by itself", async ({ page, context }) => {
  // Page 2 ends at 2:5.
  await seedProgress(context, { memorizedVerses: ["2:3", "2:4", "2:5", "2:6"] });
  await page.goto("/memorize/joins");
  await expect(page.getByText("1 of 3")).toBeVisible();
  await page.getByRole("combobox", { name: "Which verses to join" }).selectOption({ label: "the end of each page to the next page" });
  await expect(page.getByText("1 of 1")).toBeVisible();
  await expect(page.getByText("Al-Baqarah 2:5", { exact: true })).toBeVisible();
});
