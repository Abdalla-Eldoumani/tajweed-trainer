import { expect, type Locator, type Page } from "@playwright/test";

/** What opens when a word or a verse is pressed. */
export const panelOf = (page: Page) =>
  page.getByRole("dialog").filter({ has: page.getByRole("button", { name: "Play this verse" }) });

/** The marker at the end of a verse, which is its button. */
export const verseOf = (page: Page, key: string) => page.locator(`button[data-verse-key="${key}"]`);
export const wordsOf = (page: Page, key: string) => page.locator(`span[data-verse-key="${key}"]`);

// The page is built ahead of time, so it's there before it answers a click.
async function until(done: () => Promise<void>, press: () => Promise<void>): Promise<void> {
  await expect(async () => {
    await press();
    await done();
  }).toPass({ timeout: 20_000 });
}

export async function openVerse(page: Page, key: string): Promise<Locator> {
  const panel = panelOf(page);
  await until(
    () => expect(panel).toBeVisible({ timeout: 1000 }),
    () => verseOf(page, key).click({ timeout: 1000 }),
  );
  return panel;
}

/** The menu with everything that isn't in the row above the page. */
export async function openMenu(page: Page): Promise<Locator> {
  const menu = page.getByRole("dialog", { name: "This page" });
  await until(
    async () => expect(menu).toBeVisible({ timeout: 1000 }),
    async () => {
      if (!(await menu.isVisible())) await page.getByRole("button", { name: "More", exact: true }).click({ timeout: 1000 });
    },
  );
  return menu;
}
