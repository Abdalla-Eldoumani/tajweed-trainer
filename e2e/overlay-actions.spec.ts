import { test, expect, expectNoConsoleErrors } from "./support/fixtures";
import { openReader, openVerse, verseOf } from "./support/reader";

test("memorizing, bookmarking and playing on from a verse", async ({ page, consoleErrors }) => {
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem("tajweed-trainer-progress") || "{}"));
  await openReader(page, "/mushaf/page/1");
  const panel = await openVerse(page, "1:1");

  await panel.getByRole("button", { name: "Mark verse as memorized" }).click();
  await expect(panel.getByRole("button", { name: "Unmark memorized verse" })).toHaveAttribute("aria-pressed", "true");
  expect((await stored()).memorizedVerses).toContain("1:1");

  await panel.getByRole("button", { name: "Bookmark this verse" }).click();
  await expect(panel.getByRole("button", { name: "Remove verse bookmark" })).toHaveAttribute("aria-pressed", "true");
  expect((await stored()).bookmarks).toContain("1:1");

  await panel.getByRole("button", { name: "Play surah from this point onwards" }).click();
  await expect(verseOf(page, "1:1")).toHaveAttribute("aria-current", "true");

  expectNoConsoleErrors(consoleErrors);
});
