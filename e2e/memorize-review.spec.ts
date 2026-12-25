import { test, expect, seedProgress, expectNoConsoleErrors } from "./support/fixtures";

// A memorized verse with no review yet is due right away.
test("a seeded memorized verse is due in the progress review and can be revealed and graded", async ({
  page,
  context,
  consoleErrors,
}) => {
  await seedProgress(context, { memorizedVerses: ["1:1"] });

  await page.goto("/progress");

  await expect(page.getByText(/1 \/ 6236/)).toBeVisible();

  await expect(
    page.getByRole("heading", { name: "Review memorized verses" }),
  ).toBeVisible();
  const start = page.getByRole("button", { name: "Start Review" });
  await expect(start).toBeVisible();
  await start.click();

  const reveal = page.getByRole("button", { name: "Reveal" });
  await expect(reveal).toBeVisible();
  await reveal.click();

  // Each button ends with the days until the next review, so match the word alone.
  await expect(page.getByRole("button", { name: /^Again\b/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Hard\b/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Easy\b/ })).toBeVisible();
  const good = page.getByRole("button", { name: /^Good\b/ });
  await expect(good).toBeVisible();
  await good.click();

  await expect(page.getByRole("heading", { name: "Quiz Complete" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Try Again" })).toBeVisible();

  expectNoConsoleErrors(consoleErrors);
});
