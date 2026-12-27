import { questions } from "../src/data/questions/qalqalah";
import { expect, readProgress, seedProgress, test } from "./support/fixtures";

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

for (const lesson of ["noon-sakinah", "meem-sakinah", "ghunnah", "qalqalah", "madd", "laam-raa", "tafkheem-tarqeeq"]) {
  test(`every ${lesson} example is drawn, and says what to do under the rule's letters`, async ({ page }) => {
    await page.goto(`/learn/${lesson}`);
    const examples = page.getByRole("main").getByRole("listitem").locator(".q-verse");
    const all = await examples.count();
    expect(all).toBeGreaterThan(3);
    const silent: string[] = [];
    for (let i = 0; i < all; i++) {
      // Only drawn once it's near the screen.
      await examples.nth(i).scrollIntoViewIfNeeded();
      await expect(examples.nth(i).locator(".q-word").first(), `example ${i + 1}`).toBeAttached();
      if ((await examples.nth(i).locator(".q-note").count()) === 0) silent.push(await examples.nth(i).innerText());
    }
    // The raa at the end of 89:4 is said either way, so nothing is written under it.
    expect(silent).toHaveLength(lesson === "laam-raa" ? 1 : 0);
  });
}

for (const lesson of LESSONS) {
  test(`every ${lesson} question links to a part of the lesson that exists`, async ({ page }) => {
    const { questions } = await import(`../src/data/questions/${lesson}.ts`);
    const anchors = new Set<string>(questions.map((q: { explanation: { lessonAnchor: string } }) => q.explanation.lessonAnchor));
    await page.goto(`/learn/${lesson}`);
    for (const anchor of anchors) await expect(page.locator(`[id="${anchor}"]`), anchor).toHaveCount(1);
  });
}

test("choosing a letter fills its place in the drawing beside it", async ({ page }) => {
  await page.goto("/learn/makharij#al-halq");
  const throat = page.locator("#al-halq");
  const drawing = throat.getByRole("img", { name: /^The mouth and throat cut down the middle/ });
  const before = await drawing.getAttribute("aria-label");
  const place = throat.getByRole("button", { pressed: false }).last();
  await expect(async () => {
    await place.click({ timeout: 1000 });
    await expect(throat.getByRole("button").last()).toHaveAttribute("aria-pressed", "true", { timeout: 1000 });
  }).toPass();
  await expect(throat.getByRole("button", { pressed: true })).toHaveCount(1);
  expect(await drawing.getAttribute("aria-label")).not.toBe(before);
});

test("all seventeen places are in the lesson about them", async ({ page }) => {
  await page.goto("/learn/makharij");
  // Fifteen to choose from in the throat, the tongue and the lips, and one each for the open mouth and the nose.
  await expect(page.locator("#al-halq, #al-lisan, #ash-shafataan").getByRole("button")).toHaveCount(15);
  await expect(page.locator("#al-jawf, #al-khayshoom").getByRole("img")).toHaveCount(2);
});

test("holding a madd counts the beats and says whether that was enough", async ({ page }) => {
  await page.goto("/learn/madd#madd-tabeeee");
  const part = page.locator("#madd-tabeeee");
  const hold = part.getByRole("button", { name: "Press and hold" });
  await hold.scrollIntoViewIfNeeded();
  // Two beats are a second.
  await hold.focus();
  await page.waitForTimeout(500);
  await page.keyboard.down("Space");
  await page.waitForTimeout(1150);
  await page.keyboard.up("Space");
  await expect(part.getByText(/^You held it for 2 beats\./)).toBeVisible();
});

test("a part of a lesson counts as read once it has been on the screen for a while", async ({ page }) => {
  await page.goto("/learn/qalqalah");
  await expect(page.getByText(/^0 of \d+ read$/)).toBeVisible();
  await expect.poll(async () => (await readProgress(page)).readSections?.qalqalah?.length ?? 0, { timeout: 10_000 }).toBeGreaterThan(0);
  await expect(page.getByText(/^[1-9] of \d+ read$/)).toBeVisible();
});

test("a quiz question has its words once, and only says what the rule is after an answer", async ({ page }) => {
  await page.goto("/practice/madd");
  await expect(page.getByText("1 of 10")).toBeVisible();
  const words = page.locator(".q-verse");
  await expect(words).toHaveCount(1);
  await expect(words.locator(".q-note")).toHaveCount(0);
  await expect(page.getByRole("list", { name: await page.locator("#practice-prompt").innerText() }).getByRole("listitem")).toHaveCount(4);

  await page.keyboard.press("2");
  await expect(page.getByText(/^(Right|Not quite)\.$/)).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByText("2 of 10")).toBeVisible();
});

test("a quiz ends with what was missed, and those come back tomorrow", async ({ page }) => {
  const right = new Map(questions.map(({ prompt, options, correctOptionId }) => [plain(prompt.en), plain(options.find(({ id }) => id === correctOptionId)!.label.en)]));
  await page.goto("/practice/qalqalah");
  for (let i = 1; i <= 10; i++) {
    await expect(page.getByText(`${i} of 10`)).toBeVisible();
    const answers = page.getByRole("main").getByRole("listitem").getByRole("button");
    const said = (await answers.allInnerTexts()).map((text) => plain(text.replace(/^\d\s*/, "")));
    const at = said.indexOf(right.get(plain(await page.locator("#practice-prompt").innerText()))!);
    expect(at, said.join(" | ")).toBeGreaterThan(-1);
    // The first one is answered wrong, and the others right.
    await page.keyboard.press(String((i === 1 ? (at + 1) % 4 : at) + 1));
    await page.keyboard.press("Enter");
  }
  await expect(page.getByText("You got 9 of 10 right.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Look at these again" })).toBeVisible();
  const { reviews, modules } = await readProgress(page);
  expect(Object.values<{ box: number }>(reviews).filter(({ box }) => box === 1)).toHaveLength(1);
  expect(modules.qalqalah.quizScores[0].score).toBe(90);
});

/** Without the marks that the page draws in another way than the data has them. */
function plain(text: string): string {
  return text.replace(/[\u064b-\u065f\u0670\u06d6-\u06ed\u200c-\u200f\u2066-\u2069]/g, "").replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();
}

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

test("the places at the bottom of a phone keep clear of each other at twice the text size", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  const boxes = await page
    .getByRole("navigation")
    .filter({ visible: true })
    .last()
    .getByRole("link")
    .evaluateAll((links) =>
      links.map((link) => {
        const range = document.createRange();
        range.selectNodeContents(link);
        const { left, right } = range.getBoundingClientRect();
        return [left, right];
      }),
    );
  expect(boxes).toHaveLength(5);
  for (let i = 1; i < boxes.length; i++) expect(boxes[i][0]).toBeGreaterThanOrEqual(boxes[i - 1][1]);
  expect(boxes[0][0]).toBeGreaterThanOrEqual(0);
  expect(boxes[4][1]).toBeLessThanOrEqual(375);
});
