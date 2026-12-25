import { expect, type Locator, type Page } from "@playwright/test";

export const panelOf = (page: Page) =>
  page.getByRole("dialog").filter({ has: page.getByRole("button", { name: "Play this verse" }) });

export const verseOf = (page: Page, key: string) => page.locator(`[data-verse-key="${key}"] .mushaf-verse`);

// The page is built ahead of time, so the verses are there before they answer a click. This label
// only shows once they do.
export async function openReader(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await expect(page.getByRole("button", { name: "Mark verses as memorized first" })).toBeVisible();
}

export async function openVerse(page: Page, key: string): Promise<Locator> {
  await verseOf(page, key).click();
  const panel = panelOf(page);
  await expect(panel).toHaveCSS("opacity", "1");
  return panel;
}
