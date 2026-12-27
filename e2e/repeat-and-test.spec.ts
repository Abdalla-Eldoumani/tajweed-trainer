import { readFileSync } from "node:fs";
import { day, expect, expectNoConsoleErrors, readProgress, seedProgress, test } from "./support/fixtures";

test("today's repeats are added to the ones from before, and stay after a reload", async ({ page, context, consoleErrors }) => {
  await seedProgress(context, { memorizedVerses: ["2:3", "2:4", "2:5"], tikrarLog: { "2:3": { reps: 7, lastRepDate: day(-1) } } });
  await page.goto("/memorize/repeat");
  await expect(page.getByText("You’ve repeated this verse 7 times in all.")).toBeVisible();

  const said = page.getByRole("button", { name: "I said it once more" });
  for (let i = 1; i <= 3; i++) {
    await said.click();
    await expect(page.getByText(`${i} of 5 times.`)).toBeVisible();
  }
  await expect(page.getByText("You’ve repeated this verse 10 times in all.")).toBeVisible();
  // Each one is kept as it's counted, so leaving in the middle loses nothing.
  expect((await readProgress(page)).tikrarLog["2:3"]).toEqual({ reps: 10, lastRepDate: day() });

  await page.reload();
  await expect(page.getByText("You’ve repeated this verse 10 times in all.")).toBeVisible();
  expectNoConsoleErrors(consoleErrors);
});

test("every time it's heard counts too", async ({ page, context }) => {
  await seedProgress(context, { memorizedVerses: ["2:3"], settings: { tikrarTarget: 3 } });
  await page.goto("/memorize/repeat");
  await page.getByRole("button", { name: "Play it 3 times" }).click();
  await expect(page.getByText("3 of 3 times.")).toBeVisible({ timeout: 20_000 });
  expect((await readProgress(page)).tikrarLog["2:3"].reps).toBe(3);
});

test("a test keeps the words hidden until somebody has answered, and logs the score", async ({ page, context, consoleErrors }) => {
  await seedProgress(context, { memorizedVerses: ["1:1", "1:2", "1:3"] });
  await page.goto("/memorize/test");
  await expect(page.getByText("You know 3 verses there.")).toBeVisible();
  await page.getByRole("button", { name: "Start" }).click();

  const covered = page.locator(".q-covered");
  const yes = page.getByRole("button", { name: "Yes" });
  const next = page.getByRole("button", { name: "The next verse" });
  await expect(covered).toHaveCount(4);
  // There's no looking and no listening before an answer.
  await expect(page.getByRole("button", { name: "Show the verse" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Play the verse" })).toHaveCount(0);
  await yes.click();
  await expect(covered).toHaveCount(0);
  await next.click();
  await page.keyboard.press("1");
  await next.click();
  await page.keyboard.press("2");
  await page.getByRole("button", { name: "See how it went" }).click();

  await expect(page.getByText(/^You knew 2 of 3 verses in 0:\d\d\.$/)).toBeVisible();
  const earlier = page.locator("section").filter({ has: page.getByRole("heading", { name: "Earlier tests" }) });
  await expect(earlier.getByRole("listitem")).toContainText(["Al-Fatihah2 of 3 verses"]);
  const [last] = (await readProgress(page)).examLog;
  expect(last).toMatchObject({ scope: "Al-Fatihah", percent: 67, total: 3 });
  expectNoConsoleErrors(consoleErrors);
});

test("today's goals and what was done go along in a copy of the progress", async ({ page, context, consoleErrors }) => {
  await seedProgress(context, { memorizedVerses: ["1:1", "1:2", "1:3"] });
  await page.goto("/memorize");
  await page.getByRole("spinbutton", { name: "New verses to learn today" }).fill("5");
  await page.getByRole("spinbutton", { name: "Verses to go over today" }).fill("3");
  await page.keyboard.press("Enter");
  await expect(page.getByText("So far: 0 learned, 0 gone over.")).toBeVisible();

  await page.getByRole("combobox", { name: "Surah" }).selectOption({ label: "112. Al-Ikhlas" });
  await expect(page.getByText("That adds 4 verses.")).toBeVisible();
  await page.getByRole("button", { name: "Add them" }).click();
  await expect(page.getByText("So far: 4 learned, 0 gone over.")).toBeVisible();

  await page.getByRole("link", { name: "Start" }).click();
  await page.getByRole("button", { name: "Show the verse" }).click();
  await page.keyboard.press("3");
  await expect(page.getByText(/^2 of \d$/)).toBeVisible();

  const today = { memorizeGoal: 5, reviseGoal: 3, memorized: 4, revised: 1 };
  expect((await readProgress(page)).sessionJournal[day()]).toEqual(today);
  await page.goto("/settings");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save a copy" }).click()]);
  expect(JSON.parse(readFileSync(await download.path(), "utf-8")).sessionJournal[day()]).toEqual(today);
  expectNoConsoleErrors(consoleErrors);
});
