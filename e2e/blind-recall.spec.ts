import { test, expect, seedProgress, expectNoConsoleErrors } from "./support/fixtures";
import type { Locator } from "@playwright/test";

const STORAGE_KEY = "tajweed-trainer-progress";

function readProgress(page: import("@playwright/test").Page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) || "{}"), STORAGE_KEY);
}

async function currentRef(region: Locator): Promise<string> {
  return (await region.getByText(/^\d{1,3}:\d{1,3}$/).first().innerText()).trim();
}

const REGION = "Review memorized verses";

test.beforeEach(async ({ context }) => {
  // Four verses, all due now, and three hints to spend.
  await seedProgress(context, {
    memorizedVerses: ["1:1", "1:2", "1:3", "1:4"],
    settings: { peekBudget: 3 },
  });
});

test("audio-led mode hides the verse, engages audio on Start, and Reveal shows it", async ({
  page,
  consoleErrors,
}) => {
  await page.goto("/progress");

  const start = page.getByRole("button", { name: "Start Review" });
  await expect(start).toBeVisible();

  await page.getByRole("checkbox", { name: "Audio-led (blind) mode" }).check();
  await start.click();

  const region = page.getByRole("region", { name: REGION });
  await expect(region).toBeVisible();

  await expect(region.getByRole("button", { name: "Reveal" })).toBeVisible();
  await expect(region.locator(".blur-md")).toBeVisible();
  await expect(region.getByRole("button", { name: /^Good\b/ })).toHaveCount(0);

  // The verse plays by itself in this mode, so the player shows up.
  await expect(page.getByRole("region", { name: "Play" }).first()).toBeVisible();

  await region.getByRole("button", { name: "Reveal" }).click();
  await expect(region.locator(".blur-md")).toHaveCount(0);
  await expect(region.getByRole("button", { name: /^Again\b/ })).toBeVisible();
  await expect(region.getByRole("button", { name: /^Hard\b/ })).toBeVisible();
  await expect(region.getByRole("button", { name: /^Good\b/ })).toBeVisible();
  await expect(region.getByRole("button", { name: /^Easy\b/ })).toBeVisible();

  expectNoConsoleErrors(consoleErrors);
});

test("each hint spends one budget unit, and the hint disables once the budget is gone", async ({
  page,
  consoleErrors,
}) => {
  await page.goto("/progress");
  const start = page.getByRole("button", { name: "Start Review" });
  await expect(start).toBeVisible();
  await start.click();

  const region = page.getByRole("region", { name: REGION });
  const hint = region.getByRole("button", { name: "Hint" });

  // Three hints on three verses. A verse seen early can't be graded above hard.
  for (let i = 1; i <= 3; i++) {
    const ref = await currentRef(region);
    await hint.click();
    await expect
      .poll(async () => (await readProgress(page)).sessionPeekUsed?.[ref])
      .toBe(1);
    await expect
      .poll(async () => Object.keys((await readProgress(page)).sessionPeekUsed || {}).length)
      .toBe(i);
    await region.getByRole("button", { name: /^Hard\b/ }).click();
  }

  await expect(hint).toBeDisabled();
  await expect
    .poll(async () => Object.keys((await readProgress(page)).sessionPeekUsed || {}).length)
    .toBe(3);

  expectNoConsoleErrors(consoleErrors);
});

test("a peeked verse caps at hard on the buttons, the keyboard, and the focus target", async ({
  page,
  consoleErrors,
}) => {
  await page.goto("/progress");
  const start = page.getByRole("button", { name: "Start Review" });
  await expect(start).toBeVisible();
  await start.click();

  const region = page.getByRole("region", { name: REGION });
  const ref = await currentRef(region);

  await region.getByRole("button", { name: "Hint" }).click();
  await expect.poll(async () => (await readProgress(page)).sessionPeekUsed?.[ref]).toBe(1);

  const good = region.getByRole("button", { name: /^Good\b/ });
  const easy = region.getByRole("button", { name: /^Easy\b/ });
  const hard = region.getByRole("button", { name: /^Hard\b/ });
  await expect(good).toBeDisabled();
  await expect(easy).toBeDisabled();
  await expect(hard).toBeEnabled();

  await expect(hard).toBeFocused();

  // 3 and 4 are good and easy, which are off for this verse.
  await page.keyboard.press("3");
  await page.keyboard.press("4");
  expect(await currentRef(region)).toBe(ref);
  await expect(good).toBeDisabled();

  await page.keyboard.press("2");
  await expect(region.getByRole("button", { name: "Reveal" })).toBeVisible();
  expect(await currentRef(region)).not.toBe(ref);

  expectNoConsoleErrors(consoleErrors);
});

test("a reload keeps the peek consumed (budget not refilled) and finishing clears it", async ({
  page,
  context,
  consoleErrors,
}) => {
  await page.goto("/progress");
  const start = page.getByRole("button", { name: "Start Review" });
  await expect(start).toBeVisible();
  await start.click();

  const region = page.getByRole("region", { name: REGION });
  const ref = await currentRef(region);

  await region.getByRole("button", { name: "Hint" }).click();
  await expect.poll(async () => (await readProgress(page)).sessionPeekUsed?.[ref]).toBe(1);

  // seedProgress() writes on every load, so put back what the app saved before reloading.
  const persisted = await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);
  await context.addInitScript(
    ([key, value]) => {
      if (value !== null) window.localStorage.setItem(key, value);
    },
    [STORAGE_KEY, persisted] as const,
  );

  await page.reload();

  await expect(page.getByRole("button", { name: "Start Review" })).toBeVisible();
  expect((await readProgress(page)).sessionPeekUsed?.[ref]).toBe(1);

  await page.getByRole("button", { name: "Start Review" }).click();
  await expect(region).toBeVisible();
  await expect(region.getByRole("button", { name: "Hint" })).toContainText("2");

  await region.getByRole("button", { name: "Reveal" }).click();
  await expect(region.getByRole("button", { name: /^Good\b/ })).toBeDisabled();

  // Only finishing the session gives the hints back.
  await region.getByRole("button", { name: /^Hard\b/ }).click();
  for (let i = 0; i < 3; i++) {
    await region.getByRole("button", { name: "Reveal" }).click();
    await region.getByRole("button", { name: /^Good\b/ }).click();
  }

  await expect(page.getByRole("button", { name: "Try Again" })).toBeVisible();
  await expect.poll(async () => (await readProgress(page)).sessionPeekUsed).toEqual({});

  expectNoConsoleErrors(consoleErrors);
});
