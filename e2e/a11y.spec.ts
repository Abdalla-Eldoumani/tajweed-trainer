import AxeBuilder from "@axe-core/playwright";
import { expect, review, seedProgress, test } from "./support/fixtures";

const ROUTES = [
  "/",
  "/learn",
  "/learn/makharij",
  "/learn/laam-raa",
  "/mushaf",
  "/mushaf/page/1",
  "/practice",
  "/practice/madd",
  "/memorize",
  "/memorize/revise",
  "/progress",
  "/search?q=mercy",
  "/settings",
];
const THEMES = ["vellum", "pearl", "night", "sepia", "mihrab"];
const LANGUAGES = ["en", "ar"];

for (const language of LANGUAGES) {
  for (const theme of THEMES) {
    for (const route of ROUTES) {
      test(`${route} has no serious accessibility fault (${theme}, ${language})`, async ({ page, context }) => {
        // With the notes on, because the small words under the letters have to be readable too.
        await seedProgress(context, {
          settings: { theme, language, mushafNotes: true },
          memorizedVerses: ["1:1", "1:2", "1:3", "1:4"],
          memorizationReviews: { "1:1": review(-1, { lapses: 2 }), "1:2": review(5) },
        });
        await page.goto(route);
        // A scan in the wrong theme or language would pass for the wrong reason.
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        await expect(page.locator("html")).toHaveAttribute("lang", language);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

        const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
        const serious = violations
          .filter((v) => v.impact === "serious" || v.impact === "critical")
          .map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`);
        expect(serious).toEqual([]);
      });
    }
  }
}
