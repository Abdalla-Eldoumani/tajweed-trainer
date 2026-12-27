import { expect, expectNoConsoleErrors, readProgress, seedProgress, test } from "./support/fixtures";
import { stripArabicDiacritics } from "../src/lib/word-compare";
import { FATIHAH } from "./support/stub-quran";
import type { Page } from "@playwright/test";

// "end" is the verse number.
const WORDS = FATIHAH[1].words.filter((word) => word.char_type_name !== "end").map((word) => word.text_uthmani);
const field = (page: Page) => page.getByRole("textbox", { name: "The next word" });
const write = async (page: Page, word: string) => {
  await field(page).fill(word);
  await field(page).press("Enter");
};
const WRONG = "That isn’t it.";

test("a verse is written word by word and graded once", async ({ page, context, consoleErrors }) => {
  await seedProgress(context, { memorizedVerses: ["1:2"] });
  await page.goto("/memorize/writing");
  for (let i = 0; i < WORDS.length; i++) {
    await expect(page.getByText(`${i + 1} of ${WORDS.length}`)).toBeVisible();
    await expect(page.locator(".q-covered")).toHaveCount(WORDS.length - i);
    await write(page, WORDS[i]);
  }
  await expect(page.getByText("That’s the whole verse, without a mistake.")).toBeVisible();
  await page.keyboard.press("3");
  await expect.poll(async () => Object.keys((await readProgress(page)).memorizationReviews ?? {})).toEqual(["1:2"]);
  expectNoConsoleErrors(consoleErrors);
});

test("a wrong word doesn't go on, and nothing of it is kept", async ({ page, context, consoleErrors }) => {
  await seedProgress(context, { memorizedVerses: ["1:2"] });
  await page.goto("/memorize/writing");
  const wrong = WORDS[0] + "خ";
  await write(page, wrong);
  await expect(page.getByText(WRONG)).toBeVisible();
  await expect(page.getByText(`1 of ${WORDS.length}`)).toBeVisible();
  const progress = await readProgress(page);
  expect(progress.memorizationReviews ?? {}).toEqual({});
  expect(JSON.stringify(progress)).not.toContain(wrong);

  await page.getByRole("button", { name: "Show the word" }).click();
  await expect(page.getByText(`2 of ${WORDS.length}`)).toBeVisible();
  expectNoConsoleErrors(consoleErrors);
});

test("without its vowel marks a word is only right for somebody who doesn't ask for them", async ({ page, context, consoleErrors }) => {
  await seedProgress(context, { memorizedVerses: ["1:2"], settings: { diacriticInsensitive: false } });
  await page.goto("/memorize/writing");
  // Made by the app's own function.
  const bare = stripArabicDiacritics(WORDS[0]);
  expect(bare).not.toBe(WORDS[0]);
  await write(page, bare);
  await expect(page.getByText(WRONG)).toBeVisible();

  await page.getByRole("checkbox", { name: "The vowel marks and hamzas have to be right too" }).uncheck();
  await write(page, bare);
  await expect(page.getByText(`2 of ${WORDS.length}`)).toBeVisible();
  await expect(field(page)).toHaveValue("");
  expect((await readProgress(page)).settings.diacriticInsensitive).toBe(true);
  expectNoConsoleErrors(consoleErrors);
});

test("a word can be typed with the letters of any Arabic keyboard", async ({ page, context }) => {
  // The mushaf writes this one with a hamzat al-wasl that no keyboard has.
  await seedProgress(context, { memorizedVerses: ["1:3"], settings: { diacriticInsensitive: true } });
  await page.goto("/memorize/writing");
  const plain = stripArabicDiacritics(FATIHAH[2].words[0].text_uthmani).replaceAll("\u0671", "\u0627");
  await write(page, plain);
  await expect(page.getByText("2 of 2")).toBeVisible();
});
