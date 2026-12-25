import { test, expect, expectNoConsoleErrors } from "./support/fixtures";
import { openReader, openVerse, panelOf, verseOf } from "./support/reader";

test("covering the page blurs every verse, and a tap uncovers one before it opens it", async ({ page, consoleErrors }) => {
  await openReader(page, "/mushaf/page/1");
  const panel = panelOf(page);
  const blurred = (key: string) => page.locator(`[data-verse-key="${key}"] .blur-md`);

  await page.getByRole("button", { name: "Cover the page to recall" }).click();
  await expect(blurred("1:2")).toBeVisible();
  await expect(blurred("1:3")).toBeVisible();

  await verseOf(page, "1:2").click();
  await expect(blurred("1:2")).toHaveCount(0);
  await expect(blurred("1:3")).toBeVisible();
  await expect(panel).toHaveCSS("opacity", "0");

  await openVerse(page, "1:2");
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCSS("opacity", "0");

  await page.getByRole("button", { name: "Show the page" }).click();
  await openVerse(page, "1:3");

  expectNoConsoleErrors(consoleErrors);
});
