import { expect, expectNoConsoleErrors, readProgress, seedProgress, test } from "./support/fixtures";
import { openVerse, panelOf, verseOf, wordsOf } from "./support/reader";
import { FATIHAH } from "./support/stub-quran";

test("knowing a verse, bookmarking it and playing on from it", async ({ page, consoleErrors }) => {
  await page.goto("/mushaf/page/1");
  const panel = await openVerse(page, "1:1");

  await panel.getByRole("checkbox", { name: "I know this verse by heart" }).check();
  expect((await readProgress(page)).memorizedVerses).toContain("1:1");

  await panel.getByRole("checkbox", { name: "Bookmark this verse" }).check();
  expect((await readProgress(page)).bookmarks).toContain("1:1");

  await panel.getByRole("button", { name: "Play on from here" }).click();
  await expect(verseOf(page, "1:1")).toHaveAttribute("aria-current", "true");

  expectNoConsoleErrors(consoleErrors);
});

test("a word opens with its notes, its sound and its meaning, and leads to the next one", async ({ page }) => {
  await page.goto("/mushaf/page/1");
  await openVerse(page, "1:4");
  await wordsOf(page, "1:4").first().click();
  const panel = panelOf(page);
  const [first, second] = FATIHAH[3].words;
  await expect(panel.getByRole("heading", { name: "Al-Fatihah 1:4, word 1" })).toBeVisible();
  await expect(panel.getByText(first.translation.text, { exact: true })).toBeVisible();
  await expect(panel.locator(".q-note").first()).toBeAttached();

  await panel.getByRole("button", { name: "The next word" }).click();
  await expect(panel.getByText(second.translation.text, { exact: true })).toBeVisible();
});

test("the list of a verse's words has only real words in it", async ({ page, context }) => {
  await seedProgress(context, { settings: { showWordByWord: true } });
  await page.goto("/mushaf/page/1");
  const panel = await openVerse(page, "1:7");

  const list = panel.locator("section").filter({ has: page.getByRole("heading", { name: "Every word of the verse" }) });
  await expect(list.getByRole("listitem")).toHaveCount(9);
  // The verse number must not turn up as a word.
  for (const word of await list.locator('[lang="ar"]').allInnerTexts()) expect(word.trim()).not.toMatch(/^[٠-٩۰-۹]+$/);
});

test("the translation, and the tafsir for whoever asks", async ({ page }) => {
  await page.goto("/mushaf/page/1");
  const panel = await openVerse(page, "1:2");
  await expect(panel.getByText("What the translation says.")).toBeVisible();
  await panel.getByRole("button", { name: "Show tafsir" }).click();
  await expect(panel.getByText("What the tafsir says.")).toBeVisible();
});

test("a note and a tag stay with their verse", async ({ page }) => {
  await page.goto("/mushaf/page/1");
  const panel = await openVerse(page, "1:3");
  await panel.getByRole("textbox", { name: "Your note" }).fill("Slowly here");
  await expect.poll(async () => JSON.stringify((await readProgress(page)).verseNotes ?? {})).toContain("Slowly here");
  await panel.getByRole("button", { name: "Add a tag" }).click();
  await panel.getByRole("textbox", { name: "A word to find it by" }).fill("slow");
  await page.keyboard.press("Enter");
  await expect(panel.getByRole("button", { name: "Remove the tag slow" })).toBeVisible();
  expect((await readProgress(page)).entryTags).toEqual({ "1:3": ["slow"] });
});
