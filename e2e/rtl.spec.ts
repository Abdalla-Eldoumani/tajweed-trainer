import { test, expect, expectNoConsoleErrors, seedProgress } from "./support/fixtures";

test("seeded Arabic locale renders RTL with Arabic navigation labels", async ({
  page,
  context,
  consoleErrors,
}) => {
  await seedProgress(context, { settings: { language: "ar" } });
  await page.goto("/");

  const html = page.locator("html");
  await expect(html).toHaveAttribute("dir", "rtl");
  await expect(html).toHaveAttribute("lang", "ar");

  await expect(
    page.getByRole("link", { name: "المصحف" }).filter({ visible: true }).first(),
  ).toBeVisible();

  expectNoConsoleErrors(consoleErrors);
});
