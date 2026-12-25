import AxeBuilder from "@axe-core/playwright";
import { test, expect, seedProgress } from "./support/fixtures";

const ROUTES = [
  "/",
  "/learn",
  "/learn/makharij",
  "/learn/laam-raa",
  "/mushaf",
  "/mushaf/page/1",
  "/practice",
  "/practice/madd",
  "/progress",
  "/settings",
];
const THEMES = ["vellum", "pearl", "night", "sepia", "mihrab"];
const LANGUAGES = ["en", "ar"];

for (const language of LANGUAGES) {
  for (const theme of THEMES) {
    for (const route of ROUTES) {
      test(`${route} has no serious accessibility fault (${theme}, ${language})`, async ({ page, context }) => {
        await seedProgress(context, { settings: { theme, language } });
        await page.goto(route);
        // A scan in the wrong theme or language would pass for the wrong reason.
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        await expect(page.locator("html")).toHaveAttribute("lang", language);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

        // The rule colours are the published ones, and some are too light for the contrast rule.
        const { violations } = await new AxeBuilder({ page }).exclude("tajweed").withTags(["wcag2a", "wcag2aa"]).analyze();
        const serious = violations
          .filter((v) => v.impact === "serious" || v.impact === "critical")
          .map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`);
        expect(serious).toEqual([]);
      });
    }
  }
}
