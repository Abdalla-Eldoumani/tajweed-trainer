import { test, expect, seedProgress, expectNoConsoleErrors } from "./support/fixtures";
import wordsByChapter from "./fixtures/words-by-chapter.json" with { type: "json" };

// The words the stub serves. "end" is the verse number.
const WORDS_1_7 = (wordsByChapter.verses.find((v) => v.verse_key === "1:7")?.words ?? [])
  .filter((w) => w.char_type_name !== "end")
  .map((w) => w.text_uthmani);
const FIRST_CHUNK_WORD = WORDS_1_7[2]; // in chunk 0 (words 0..3)
const LAST_WORD = WORDS_1_7[WORDS_1_7.length - 1]; // final word, only shown once the prefix reaches it

const REGION = "Drill a verse in chunks"; // segment.title

function readProgress(page: import("@playwright/test").Page) {
  return page.evaluate(() =>
    JSON.parse(localStorage.getItem("tajweed-trainer-progress") || "{}"),
  );
}

test("the segment drill splits a memorized verse, drills each chunk, chains them, and records one whole-verse grade", async ({
  page,
  context,
  consoleErrors,
}) => {
  await seedProgress(context, { memorizedVerses: ["1:7"] });
  await page.goto("/progress");

  const start = page.getByRole("button", { name: "Start chunk drill" });
  await expect(start).toBeVisible();
  await start.click();

  const region = page.getByRole("region", { name: REGION });
  await expect(region).toBeVisible();

  await expect(region.getByText("Drilling chunks")).toBeVisible();
  const shownInChunk0 = (await region.locator('[lang="ar"]').allInnerTexts()).join(" ");
  expect(shownInChunk0).toContain(FIRST_CHUNK_WORD); // a revealed word
  expect(shownInChunk0).not.toContain(LAST_WORD); // a not-yet-revealed word

  await region.getByRole("button", { name: "Next chunk" }).click();
  await region.getByRole("button", { name: "Next chunk" }).click();
  await region.getByRole("button", { name: "Chain the chunks" }).click();

  await expect(region.getByText("Chaining chunks")).toBeVisible();
  await region.getByRole("button", { name: "Reveal chunk" }).click();
  await region.getByRole("button", { name: "Next chunk" }).click();
  await region.getByRole("button", { name: "Reveal chunk" }).click();
  await region.getByRole("button", { name: "Finish" }).click();

  await expect(region.getByText("Grade the whole verse (optional)")).toBeVisible();
  const good = region.getByRole("button", { name: /^Good\b/ });
  await expect(good).toBeVisible();
  await good.click();

  await expect
    .poll(async () => Object.keys((await readProgress(page)).memorizationReviews || {}))
    .toEqual(["1:7"]);

  expectNoConsoleErrors(consoleErrors);
});

test("with misaligned segments the drill offers whole-verse play and keeps the chunks drillable", async ({
  page,
  context,
  consoleErrors,
}) => {
  // The stub's timings are for a verse of four words and 1:7 has nine, so there's no playing part
  // of it.
  await seedProgress(context, { memorizedVerses: ["1:7"] });
  await page.goto("/progress");

  await page.getByRole("button", { name: "Start chunk drill" }).click();
  const region = page.getByRole("region", { name: REGION });
  await expect(region.getByText("Drilling chunks")).toBeVisible();

  await region.getByRole("button", { name: "Play this verse" }).click();
  await expect(page.getByRole("region", { name: "Play" }).first()).toBeVisible();

  await region.getByRole("button", { name: "Next chunk" }).click();
  await expect(region.getByRole("button", { name: "Next chunk" })).toBeVisible();

  expectNoConsoleErrors(consoleErrors);
});

test("a short verse shows the no-split note and presents the verse whole", async ({
  page,
  context,
  consoleErrors,
}) => {
  // Two words are too few to split.
  await seedProgress(context, { memorizedVerses: ["1:3"] });
  await page.goto("/progress");

  await page.getByRole("button", { name: "Start chunk drill" }).click();
  const region = page.getByRole("region", { name: REGION });
  await expect(region).toBeVisible();

  await expect(region.getByText("This verse is short. No split needed.")).toBeVisible();
  await expect(region.getByRole("button", { name: "Play this verse" })).toBeVisible();
  await expect(region.getByText("Grade the whole verse (optional)")).toBeVisible();

  await region.getByRole("button", { name: "Skip grading" }).click();
  await expect(page.getByRole("button", { name: "Start chunk drill" })).toBeVisible();
  expect((await readProgress(page)).memorizationReviews ?? {}).toEqual({});

  expectNoConsoleErrors(consoleErrors);
});

test("the reading-depth word-by-word renders only real words after the ayah-end marker filter", async ({
  page,
  context,
  consoleErrors,
}) => {
  await seedProgress(context, { settings: { showWordByWord: true } });
  await page.goto("/mushaf/page/1");

  await expect(
    page.getByRole("button", { name: "Mark verses as memorized first" }),
  ).toBeVisible();

  await page
    .getByRole("button", { name: "Translation, tafsir, and verse actions (1:7)" })
    .click();
  const overlay = page.getByRole("dialog").filter({
    has: page.getByRole("button", { name: "Play this verse" }),
  });
  await expect(overlay).toBeVisible();

  await overlay.getByRole("button", { name: "Translation and tafsir" }).click();
  const heading = overlay.getByRole("heading", { name: "Word by word" });
  await expect(heading).toBeVisible();

  const wordByWord = heading.locator("xpath=..");
  const wordCells = wordByWord.getByRole("button");
  await expect(wordCells).toHaveCount(WORDS_1_7.length);
  expect(WORDS_1_7.length).toBe(9);

  // The verse number must not turn up as a word.
  await expect(overlay.getByRole("button", { name: "(7)" })).toHaveCount(0);
  const arabicCells = await wordByWord.locator('[lang="ar"]').allInnerTexts();
  for (const cell of arabicCells) {
    expect(cell.trim()).not.toMatch(/^[٠-٩۰-۹]+$/);
  }

  expectNoConsoleErrors(consoleErrors);
});
