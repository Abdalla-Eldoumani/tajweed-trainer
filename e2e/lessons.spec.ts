import { test, expect, seedProgress } from "./support/fixtures";

const LESSONS = [
  "makharij",
  "noon-sakinah",
  "meem-sakinah",
  "ghunnah",
  "qalqalah",
  "madd",
  "laam-raa",
  "tafkheem-tarqeeq",
  "waqf",
];

test("every qalqalah example marks one place in its verse", async ({ page }) => {
  await page.goto("/learn/qalqalah");
  const closed = page.locator('h3 button[aria-expanded="false"]');
  while ((await closed.count()) > 0) await closed.first().click();

  const examples = page.locator(".quran-frame");
  expect(await examples.count()).toBeGreaterThan(3);
  for (const example of await examples.all()) await expect(example.locator("mark")).toHaveCount(1);
});

for (const lesson of LESSONS) {
  test(`every ${lesson} question links to a part of the lesson that exists`, async ({ page }) => {
    const { questions } = await import(`../src/data/questions/${lesson}.ts`);
    const anchors = new Set<string>(questions.map((q: { explanation: { lessonAnchor: string } }) => q.explanation.lessonAnchor));
    await page.goto(`/learn/${lesson}`);
    for (const anchor of anchors) await expect(page.locator(`[id="${anchor}"]`), anchor).toHaveCount(1);
  });
}

test("a region picked on the drawing opens its letters", async ({ page }) => {
  await page.goto("/learn/makharij#al-khayshoom");
  const region = (name: RegExp) => page.getByRole("button", { name, expanded: true });
  await expect(region(/Al-Khayshoom/)).toBeVisible();
  await page.getByRole("button", { name: /Al-Halq/ }).last().click();
  await expect(region(/Al-Halq/)).toBeVisible();
});

test("a quiz question shows its Arabic once", async ({ page }) => {
  await page.goto("/practice/madd");
  await page.getByRole("button", { name: "Start Quiz" }).click();
  const arabic = (await page.locator(".quran-frame [lang=ar]").first().innerText()).trim();
  expect(arabic).not.toBe("");
  await expect(page.locator("main").getByText(arabic, { exact: true })).toHaveCount(1);
});

test("the Arabic table keeps its headings on one line on a phone", async ({ page, context }) => {
  await seedProgress(context, { settings: { language: "ar" } });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/learn/noon-sakinah");
  for (const heading of await page.locator("th").all()) {
    const lines = await heading.evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return new Set(Array.from(range.getClientRects(), (r) => Math.round(r.top))).size;
    });
    expect(lines).toBe(1);
  }
});

test("the tab labels keep clear of each other at twice the text size", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  const labels = page.getByRole("navigation", { name: "Quick navigation" }).locator("a span");
  const boxes = await labels.evaluateAll((els) => els.map((el) => el.getBoundingClientRect()).map((r) => [r.left, r.right]));
  expect(boxes.length).toBeGreaterThan(4);
  for (let i = 1; i < boxes.length; i++) expect(boxes[i][0]).toBeGreaterThanOrEqual(boxes[i - 1][1]);
});
