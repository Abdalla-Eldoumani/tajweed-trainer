import { test, expect, expectNoConsoleErrors } from "./support/fixtures";
import type { Page } from "@playwright/test";

const heading = (page: Page) => page.getByRole("heading", { level: 1 });

// Opens the home page once, waits for the service worker to finish saving, and cuts the connection.
async function visitHomeThenGoOffline(page: Page) {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.context().setOffline(true);
}

test("a lesson nobody opened before opens offline", async ({ page }) => {
  await visitHomeThenGoOffline(page);

  await page.goto("/learn/madd");
  await expect(heading(page)).toHaveText("Rules of Madd (Elongation)");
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
  await expect(heading(page)).toHaveText("Madd");
  await page.getByRole("button", { name: "Start Quiz" }).click();
  await expect(page.locator("#practice-prompt")).not.toBeEmpty();
});

test("a mushaf page is there offline once it was opened, and says so when it wasn't", async ({ page }) => {
  await page.goto("/mushaf/page/2");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.keyboard.press("ArrowRight");
  await expect(heading(page)).toHaveText("Page 3");
  await page.waitForFunction(() => caches.match("/mushaf/page/3"));

  await page.context().setOffline(true);
  await page.goto("/mushaf/page/3");
  await expect(heading(page)).toHaveText("Page 3");
  await expect(page.locator('[data-verse-key="2:6"]')).toBeVisible();

  await page.goto("/mushaf/page/300");
  await expect(heading(page).first()).toHaveText("This page isn't saved on this device yet");
});

test("the manifest names the app", async ({ page, consoleErrors }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", /manifest/);
  const manifest = await (await page.request.get("/manifest.webmanifest")).json();
  expect(manifest.name).toBe("Tajweed Trainer");
  expectNoConsoleErrors(consoleErrors);
});
