import { test, expect, seedProgress, expectNoConsoleErrors } from "./support/fixtures";
import wordsByChapter from "./fixtures/words-by-chapter.json" with { type: "json" };
import { stripArabicDiacritics } from "../src/lib/word-compare";

// The words the stub serves. "end" is the verse number.
const WORDS_1_2 = (wordsByChapter.verses.find((v) => v.verse_key === "1:2")?.words ?? [])
  .filter((w) => w.char_type_name !== "end")
  .map((w) => w.text_uthmani);

const REGION = "Type the next word from memory"; // typing.title
const START = "Start typing recall"; // typing.startDrill
const INPUT_LABEL = "Type the word here"; // typing.inputLabel
const WRONG_FEEDBACK = "Not quite. Try again"; // typing.wrong
const GRADE_PROMPT = "Grade this verse (optional)"; // typing.gradePrompt

function readProgress(page: import("@playwright/test").Page) {
  return page.evaluate(() =>
    JSON.parse(localStorage.getItem("tajweed-trainer-progress") || "{}"),
  );
}

async function startDrill(page: import("@playwright/test").Page) {
  const start = page.getByRole("button", { name: START });
  await expect(start).toBeVisible();
  await start.click();
  const region = page.getByRole("region", { name: REGION });
  await expect(region).toBeVisible();
  return region;
}

test("types the verse word by word by exact match and records one grade", async ({
  page,
  context,
  consoleErrors,
}) => {
  await seedProgress(context, { memorizedVerses: ["1:2"] });
  await page.goto("/progress");

  const region = await startDrill(page);
  const input = region.getByRole("textbox", { name: INPUT_LABEL });

  for (let i = 0; i < WORDS_1_2.length; i++) {
    await expect(region.getByText(`Word ${i + 1} of ${WORDS_1_2.length}`)).toBeVisible();
    await input.fill(WORDS_1_2[i]);
    await input.press("Enter");
    if (i < WORDS_1_2.length - 1) {
      await expect(region.getByText(`Word ${i + 2} of ${WORDS_1_2.length}`)).toBeVisible();
      await expect(input).toHaveValue("");
    }
  }

  await expect(region.getByText(GRADE_PROMPT)).toBeVisible();
  const good = region.getByRole("button", { name: /^Good\b/ });
  await expect(good).toBeVisible();
  await good.click();

  await expect
    .poll(async () => Object.keys((await readProgress(page)).memorizationReviews || {}))
    .toEqual(["1:2"]);

  expectNoConsoleErrors(consoleErrors);
});

test("a wrong input does not advance and mutates no content", async ({
  page,
  context,
  consoleErrors,
}) => {
  await seedProgress(context, { memorizedVerses: ["1:2"] });
  await page.goto("/progress");

  const region = await startDrill(page);
  const input = region.getByRole("textbox", { name: INPUT_LABEL });

  const wrong = WORDS_1_2[0] + "خ";
  await input.fill(wrong);
  await input.press("Enter");

  await expect(region.getByText(WRONG_FEEDBACK)).toBeVisible();
  await expect(region.getByText(`Word 1 of ${WORDS_1_2.length}`)).toBeVisible();

  const progress = await readProgress(page);
  expect(progress.memorizationReviews ?? {}).toEqual({});
  expect(JSON.stringify(progress)).not.toContain(wrong);

  expectNoConsoleErrors(consoleErrors);
});

test("diacritic-insensitive OFF: a marks-only-different input does not advance", async ({
  page,
  context,
  consoleErrors,
}) => {
  await seedProgress(context, {
    memorizedVerses: ["1:2"],
    settings: { diacriticInsensitive: false },
  });
  await page.goto("/progress");

  const region = await startDrill(page);
  const input = region.getByRole("textbox", { name: INPUT_LABEL });

  // The first word without its vowel marks, made by the app's own function.
  const stripped = stripArabicDiacritics(WORDS_1_2[0]);
  expect(stripped).not.toBe(WORDS_1_2[0]);
  await input.fill(stripped);
  await input.press("Enter");

  await expect(region.getByText(WRONG_FEEDBACK)).toBeVisible();
  await expect(region.getByText(`Word 1 of ${WORDS_1_2.length}`)).toBeVisible();

  expectNoConsoleErrors(consoleErrors);
});

test("diacritic-insensitive ON: the same marks-only-different input advances", async ({
  page,
  context,
  consoleErrors,
}) => {
  await seedProgress(context, {
    memorizedVerses: ["1:2"],
    settings: { diacriticInsensitive: true },
  });
  await page.goto("/progress");

  const region = await startDrill(page);
  const input = region.getByRole("textbox", { name: INPUT_LABEL });

  await input.fill(stripArabicDiacritics(WORDS_1_2[0]));
  await input.press("Enter");

  await expect(region.getByText(`Word 2 of ${WORDS_1_2.length}`)).toBeVisible();
  await expect(input).toHaveValue("");

  expectNoConsoleErrors(consoleErrors);
});
