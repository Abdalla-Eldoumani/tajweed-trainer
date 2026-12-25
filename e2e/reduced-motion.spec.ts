import { test, expect, expectNoConsoleErrors } from "./support/fixtures";

test("prefers-reduced-motion is honored", async ({ page, consoleErrors }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");

  const matches = await page.evaluate(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  expect(matches).toBe(true);

  const animationName = await page
    .locator(".route-enter")
    .first()
    .evaluate((element) => getComputedStyle(element).animationName);
  expect(animationName).toBe("none");

  expectNoConsoleErrors(consoleErrors);
});
