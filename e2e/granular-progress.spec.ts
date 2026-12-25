import { test, expect, seedProgress, expectNoConsoleErrors } from "./support/fixtures";

const RINGS_REGION = "Hizb & rub' coverage";

test("the hizb rings render at zero for a learner with nothing memorized", async ({
  page,
  context,
  consoleErrors,
}) => {
  

  await page.goto("/progress");

  const rings = page.getByRole("region", { name: RINGS_REGION });
  await expect(rings).toBeVisible();

  const hizb1 = rings.locator('li[aria-label^="Hizb 1:"]');
  await expect(hizb1).toHaveAttribute("aria-label", /^Hizb 1: 0% memorized\b/);

  expectNoConsoleErrors(consoleErrors);
});

test("seeding all of Al-Fatihah fills the covering hizb and rub' rings", async ({
  page,
  context,
  consoleErrors,
}) => {
  await seedProgress(context, {
    memorizedVerses: ["1:1", "1:2", "1:3", "1:4", "1:5", "1:6", "1:7"],
  });

  await page.goto("/progress");

  const rings = page.getByRole("region", { name: RINGS_REGION });
  await expect(rings).toBeVisible();

  // Not 0%, and not the zero of 10%.
  const hizb1 = rings.locator('li[aria-label^="Hizb 1:"]');
  await expect(hizb1).toHaveAttribute("aria-label", /^Hizb 1: [1-9]\d*% memorized\b/);

  await rings.getByRole("button", { name: "Show rub' al-hizb rings" }).click();
  const rub1 = rings.locator("li[aria-label^=\"Rub' 1:\"]");
  await expect(rub1).toHaveAttribute("aria-label", /^Rub' 1: [1-9]\d*% memorized\b/);

  expectNoConsoleErrors(consoleErrors);
});

test("a recall play honors the seeded revision reciter, not the browse reciter", async ({
  page,
  context,
  consoleErrors,
}) => {
  // Two reciters, so the request shows which one was asked for.
  await seedProgress(context, {
    memorizedVerses: ["1:1", "1:2", "1:3"],
    settings: { reciter: "12", revisionReciter: "7" },
  });

  const byAyahReciters = new Set<string>();
  page.on("request", (req) => {
    const m = req.url().match(/\/recitations\/([^/]+)\/by_ayah\//);
    if (m) byAyahReciters.add(m[1]);
  });

  await page.goto("/progress");

  await expect(page.getByRole("heading", { name: "Review memorized verses" })).toBeVisible();
  await page.getByRole("button", { name: "Start Review" }).click();

  const review = page.getByRole("region", { name: "Review memorized verses" });
  await expect(review).toBeVisible();

  const audioReq = page.waitForRequest(/\/recitations\/7\/by_ayah\//);
  await review.getByRole("button", { name: "Play this verse" }).click();
  await audioReq;

  expect(byAyahReciters.has("7")).toBe(true);
  expect(byAyahReciters.has("12")).toBe(false);

  expectNoConsoleErrors(consoleErrors);
});
