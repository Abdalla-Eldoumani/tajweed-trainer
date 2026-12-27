import { expect, expectNoConsoleErrors, seedProgress, test } from "./support/fixtures";
import type { Page } from "@playwright/test";

const heading = (page: Page) => page.getByRole("heading", { level: 1 });

async function whenSaved(page: Page) {
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

// Opens the home page once, waits for the service worker to finish saving, and cuts the connection.
async function visitHomeThenGoOffline(page: Page) {
  await page.goto("/");
  await whenSaved(page);
  await page.context().setOffline(true);
}

test("a lesson nobody opened before opens offline, and says that there's no connection", async ({ page }) => {
  await visitHomeThenGoOffline(page);

  await page.goto("/learn/madd");
  await expect(heading(page)).toHaveText("Rules of Madd (Elongation)");
  await expect(page.getByText("There’s no connection.")).toBeVisible();
  await page.goto("/learn/makharij");
  await expect(heading(page)).toHaveText(/Makharij/);
});

test("a lesson link still works offline", async ({ page }) => {
  await visitHomeThenGoOffline(page);
  await page.getByRole("main").getByRole("link", { name: /Qalqalah/ }).first().click();
  await expect(page).toHaveURL(/\/learn\/qalqalah$/);
  await expect(heading(page)).toHaveText(/Qalqalah/);
});

test("a quiz nobody opened before runs offline", async ({ page }) => {
  await visitHomeThenGoOffline(page);
  await page.goto("/practice/madd");
  await expect(heading(page)).toHaveText(/Madd/);
  await expect(page.locator("#practice-prompt")).not.toBeEmpty();
  await page.keyboard.press("1");
  await expect(page.getByText(/^(Right|Not quite)\.$/)).toBeVisible();
});

test("the page about memorizing works offline with its drawing, and so does an exercise", async ({ page, context }) => {
  await seedProgress(context, { memorizedVerses: ["1:1", "1:2"] });
  await visitHomeThenGoOffline(page);
  await page.goto("/memorize");
  await expect(page.getByText("You know 2 verses by heart")).toBeVisible();
  await expect(page.locator("[data-first] path").first()).toBeAttached();
  await page.goto("/memorize/revise");
  await expect(page.getByText("1 of 2")).toBeVisible();
  await page.getByRole("button", { name: "Show the verse" }).click();
  await expect(page.locator(".q-covered")).toHaveCount(0);
});

test("a mushaf page is there offline once it was opened, and says so when it wasn't", async ({ page }) => {
  await page.goto("/mushaf/page/2");
  await whenSaved(page);
  await page.keyboard.press("ArrowRight");
  await expect(heading(page)).toHaveText("Page 3");
  await page.waitForFunction(() => caches.match("/mushaf/page/3"));

  await page.context().setOffline(true);
  await page.goto("/mushaf/page/3");
  await expect(heading(page)).toHaveText("Page 3");
  await expect(page.locator('span[data-verse-key="2:6"]').first()).toBeVisible();

  await page.goto("/mushaf/page/300");
  await expect(heading(page).first()).toHaveText("This page isn't saved on this device yet");
});

test("the mushaf's fonts are never put away with the site's own files", async ({ page }) => {
  await page.goto("/mushaf/page/2");
  await whenSaved(page);
  const saved = await page.evaluate(async () => {
    const names = await caches.keys();
    const requests = await Promise.all(names.map(async (name) => (await caches.open(name)).keys()));
    return requests.flat().map(({ url }) => url);
  });
  expect(saved.length).toBeGreaterThan(20);
  expect(saved.filter((url) => !url.startsWith("http://localhost"))).toEqual([]);
});

test("the manifest names the app", async ({ page, consoleErrors }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", /manifest/);
  const manifest = await (await page.request.get("/manifest.webmanifest")).json();
  expect(manifest.name).toBe("Tajweed Trainer");
  for (const { src } of manifest.icons) expect((await page.request.get(src)).status()).toBe(200);
  expectNoConsoleErrors(consoleErrors);
});
