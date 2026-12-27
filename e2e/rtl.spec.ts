import { expect, expectNoConsoleErrors, seedProgress, test } from "./support/fixtures";

test("in Arabic the page is mirrored and its places have Arabic names", async ({ page, context, consoleErrors }) => {
  await seedProgress(context, { settings: { language: "ar" } });
  await page.goto("/");

  const html = page.locator("html");
  await expect(html).toHaveAttribute("dir", "rtl");
  await expect(html).toHaveAttribute("lang", "ar");

  const place = (name: string) => page.getByRole("navigation").getByRole("link", { name }).filter({ visible: true }).first();
  await expect(place("المصحف")).toBeVisible();
  const [learn, search] = [await place("تعلّم").boundingBox(), await place("بحث").boundingBox()];
  expect(learn!.x).toBeGreaterThan(search!.x);

  expectNoConsoleErrors(consoleErrors);
});

test("the language changes in place and stays", async ({ page }) => {
  await page.goto("/learn/madd");
  await expect(async () => {
    await page.getByRole("button", { name: "التبديل إلى العربية" }).click({ timeout: 1000 });
    await expect(page.locator("html")).toHaveAttribute("lang", "ar", { timeout: 1000 });
  }).toPass();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("أحكام المد");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});
