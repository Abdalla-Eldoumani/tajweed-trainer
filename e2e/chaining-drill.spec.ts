import { test, expect, seedProgress, expectNoConsoleErrors } from "./support/fixtures";

// 1:1 is memorized, so the drill cues 1:1 and asks for 1:2.
function readProgress(page: import("@playwright/test").Page) {
  return page.evaluate(() =>
    JSON.parse(localStorage.getItem("tajweed-trainer-progress") || "{}"),
  );
}

test("the chaining drill cues the tail, reveals the head, and grades it into the scheduler", async ({
  page,
  context,
  consoleErrors,
}) => {
  await seedProgress(context, { memorizedVerses: ["1:1"] });

  await page.goto("/progress");

  await expect(
    page.getByRole("heading", { name: "Chain memorized verses" }),
  ).toBeVisible();
  const start = page.getByRole("button", { name: "Start chaining" });
  await expect(start).toBeVisible();
  await start.click();

  const reveal = page.getByRole("button", { name: "Reveal" });
  await expect(reveal).toBeVisible();
  await reveal.click();

  const good = page.getByRole("button", { name: /^Good\b/ });
  await expect(good).toBeVisible();
  await good.click();

  await expect
    .poll(async () => Object.keys((await readProgress(page)).memorizationReviews || {}))
    .toContain("1:2");

  expectNoConsoleErrors(consoleErrors);
});

// Both drills on the page listen for the keys 1 to 4, and one press must grade only one of them.
test("keyboard grading is scoped to the focused drill, not both at once", async ({
  page,
  context,
}) => {
  await seedProgress(context, { memorizedVerses: ["1:1"] });
  await page.goto("/progress");

  await page.getByRole("button", { name: "Start Review" }).click();
  await page.getByRole("button", { name: "Reveal" }).click();

  await page.getByRole("button", { name: "Start chaining" }).click();
  await page.getByRole("button", { name: "Reveal" }).click();

  await expect(page.getByRole("button", { name: /^Good\b/ }).last()).toBeFocused();

  await page.keyboard.press("3");

  await expect
    .poll(async () => (await readProgress(page)).memorizationReviews || {})
    .toHaveProperty("1:2");
  expect((await readProgress(page)).memorizationReviews).not.toHaveProperty("1:1");
});

// The same with three drills, each on a verse of its own: 1:1, 1:2 and 1:4.
test("keyboard grading with three drills stays scoped to the focused drill", async ({
  page,
  context,
}) => {
  await seedProgress(context, { memorizedVerses: ["1:1", "1:4"] });
  await page.goto("/progress");

  await page.getByRole("button", { name: "Start Review" }).click();
  await page.getByRole("button", { name: "Reveal" }).click();

  await page.getByRole("button", { name: "Start chaining" }).click();
  await page.getByRole("button", { name: "Reveal" }).click();

  await page.getByLabel("Pick a memorized verse").selectOption("1:4");
  await page.getByRole("button", { name: "Start chunk drill" }).click();

  const segment = page.getByRole("region", { name: "Drill a verse in chunks" });
  await expect(segment.getByRole("button", { name: /^Good\b/ })).toBeFocused();

  await page.keyboard.press("3");

  await expect
    .poll(async () => Object.keys((await readProgress(page)).memorizationReviews || {}))
    .toEqual(["1:4"]);
});
