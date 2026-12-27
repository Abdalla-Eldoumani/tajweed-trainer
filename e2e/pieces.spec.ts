import { expect, expectNoConsoleErrors, readProgress, seedProgress, test } from "./support/fixtures";
import type { Page } from "@playwright/test";

const words = (page: Page) => page.locator(".q-verse .q-word");
const shown = (page: Page) => page.locator(".q-verse .q-word .q-text");
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();

test("a verse is learned in pieces, joined up, and graded as a whole", async ({ page, context, consoleErrors }) => {
  await seedProgress(context, { memorizedVerses: ["1:7"] });
  await page.goto("/memorize/pieces");

  // Nine words, four at a time, and the verse's number with the last one.
  await expect(page.getByText("Piece 1 of 3.")).toBeVisible();
  await expect(words(page)).toHaveCount(4);
  await press(page, "The next piece");
  await expect(words(page)).toHaveCount(4);
  await press(page, "The next piece");
  await expect(words(page)).toHaveCount(2);
  await press(page, "Now join them");

  // The second piece is only lines to say it on.
  await expect(words(page)).toHaveCount(8);
  await expect(page.locator(".q-covered")).toHaveCount(4);
  await press(page, "Show the piece");
  await expect(shown(page)).toHaveCount(8);
  await press(page, "Next");
  await expect(page.locator(".q-covered")).toHaveCount(1);
  await press(page, "Show the piece");
  await press(page, "Next");

  await expect(page.getByText("That’s the whole verse.")).toBeVisible();
  await page.keyboard.press("3");
  await expect.poll(async () => Object.keys((await readProgress(page)).memorizationReviews ?? {})).toEqual(["1:7"]);
  expectNoConsoleErrors(consoleErrors);
});

test("when the timings don't fit the words the whole verse plays, and the pieces still work", async ({ page, context, consoleErrors }) => {
  // The stub's timings are for a verse of four words and 1:7 has nine, so there's no playing part of it.
  await seedProgress(context, { memorizedVerses: ["1:7"] });
  await page.goto("/memorize/pieces");
  await press(page, "Hear it");
  await expect(page.getByRole("region", { name: "Player" })).toBeVisible();
  await press(page, "The next piece");
  await expect(page.getByText("Piece 2 of 3.")).toBeVisible();
  expectNoConsoleErrors(consoleErrors);
});

test("a short verse isn't split, and doesn't have to be graded", async ({ page, context, consoleErrors }) => {
  await seedProgress(context, { memorizedVerses: ["1:3"] });
  await page.goto("/memorize/pieces");
  await expect(page.getByText("This verse is too short to split.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Play the verse" })).toBeVisible();
  await press(page, "Leave it ungraded");
  expect((await readProgress(page)).memorizationReviews ?? {}).toEqual({});
  expectNoConsoleErrors(consoleErrors);
});

test("somebody who knows nothing yet can learn a verse here and add it", async ({ page }) => {
  await page.goto("/memorize");
  await page.getByRole("link", { name: "in pieces" }).click();
  await expect(page).toHaveURL(/\/memorize\/pieces$/);
  await page.getByRole("combobox", { name: "Surah" }).selectOption({ label: "Al-Ikhlas" });
  await expect(page.getByText("This verse is too short to split.")).toBeVisible();
  await press(page, "I know it by heart now");
  await expect(page.getByRole("heading", { name: "How did it go?" })).toBeVisible();
  expect((await readProgress(page)).memorizedVerses).toEqual(["112:1"]);
});
