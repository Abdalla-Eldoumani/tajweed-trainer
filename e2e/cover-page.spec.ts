import { expect, expectNoConsoleErrors, seedProgress, test } from "./support/fixtures";
import { openMenu, openVerse, panelOf, verseOf, wordsOf } from "./support/reader";
import type { Page } from "@playwright/test";

const covered = (page: Page, key: string) => wordsOf(page, key).first().and(page.locator('[data-state~="covered"]'));

test("covering the page hides every verse, and a press uncovers one before it opens it", async ({ page, consoleErrors }) => {
  await page.goto("/mushaf/page/1");
  const menu = await openMenu(page);
  await menu.getByRole("checkbox", { name: "Cover the page" }).check();
  await expect(covered(page, "1:2")).toBeVisible();
  await expect(covered(page, "1:3")).toBeVisible();
  // Nobody finds the words by listening or searching either.
  await expect(wordsOf(page, "1:2").first().locator(".q-text")).toHaveCount(0);

  await page.getByRole("button", { name: "Uncover verse 1:2" }).click();
  await expect(covered(page, "1:2")).toHaveCount(0);
  await expect(covered(page, "1:3")).toBeVisible();
  await expect(panelOf(page)).toHaveCount(0);

  await verseOf(page, "1:2").click();
  await expect(panelOf(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panelOf(page)).toHaveCount(0);

  await (await openMenu(page)).getByRole("checkbox", { name: "Cover the page" }).uncheck();
  await expect(covered(page, "1:3")).toHaveCount(0);
  await openVerse(page, "1:3");

  expectNoConsoleErrors(consoleErrors);
});

test("only the verses somebody knows are covered when that's what's asked", async ({ page, context }) => {
  await seedProgress(context, { memorizedVerses: ["1:3"] });
  await page.goto("/mushaf/page/1");
  await (await openMenu(page)).getByRole("checkbox", { name: "Cover the verses you know by heart" }).check();
  await expect(covered(page, "1:3")).toBeVisible();
  await expect(covered(page, "1:2")).toHaveCount(0);
});

test("a covered verse comes out word by word as it's recited", async ({ page }) => {
  await page.goto("/mushaf/page/1");
  await (await openMenu(page)).getByRole("checkbox", { name: /^Uncover each word/ }).check();
  const panel = await openVerse(page, "1:1");
  await panel.getByRole("button", { name: "Play this verse" }).click();
  await expect(covered(page, "1:1")).toHaveCount(0);
  await expect(wordsOf(page, "1:1").last().and(page.locator('[data-state~="covered"]'))).toBeVisible();
});

test("the page can show one rule and fade the other verses", async ({ page }) => {
  await page.goto("/mushaf/page/1");
  const menu = await openMenu(page);
  const inks = () => page.locator(".m-row .q-glyph").evaluateAll((all) => [...new Set(all.map((el) => el.className.match(/ink-(\w+)/)?.[1]))].sort());
  expect(await inks()).toEqual(["full"]);
  await menu.getByRole("combobox", { name: "Highlight one rule" }).selectOption({ label: "only heavy letters" });
  await expect.poll(inks).toEqual(["heavy", "plain"]);

  await menu.getByRole("checkbox", { name: "Fade the other verses" }).check();
  await openVerse(page, "1:4");
  await expect(wordsOf(page, "1:5").first()).toHaveAttribute("data-state", /faded/);
  await expect(wordsOf(page, "1:4").first()).not.toHaveAttribute("data-state", /faded/);
});
