import { expect, seedProgress, test } from "./support/fixtures";

test("a page prints on white from any paper, without the controls and with its notes inside the frame", async ({ page, context }) => {
  await seedProgress(context, { settings: { theme: "night", mushafNotes: true } });
  await page.goto("/mushaf/page/3");
  await expect(page.locator(".q-note > b").first()).toBeVisible();
  const paper = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(await paper()).not.toBe("rgb(255, 255, 255)");

  await page.emulateMedia({ media: "print" });
  expect(await paper()).toBe("rgb(255, 255, 255)");
  await expect(page.locator("header, aside, nav, footer").filter({ visible: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /play/i })).toHaveCount(0);
  const out = await page.evaluate(() => {
    const frame = document.querySelector(".m-frame")!.getBoundingClientRect();
    return [...document.querySelectorAll(".m-frame .q-note > b, .m-frame .q-word")].filter((el) => {
      const box = el.getBoundingClientRect();
      return box.left < frame.left || box.right > frame.right;
    }).length;
  });
  expect(out).toBe(0);
});

test("a lesson prints the words nobody has scrolled to", async ({ page }) => {
  await page.goto("/learn/madd");
  const word = page.locator(".q-verse").last().locator(".q-text-version").first();
  await expect(word).toBeAttached();
  await expect(word).toBeHidden();
  await page.emulateMedia({ media: "print" });
  await expect(word).toBeVisible();
});
