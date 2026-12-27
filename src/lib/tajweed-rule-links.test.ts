import { describe, it, expect } from "vitest";
import { TAJWEED_RULE_LINKS, getLessonLinkForClass } from "@/lib/tajweed-rule-links";
import { TAJWEED_COLORS } from "@/lib/tajweed-colors";
import learningPath from "@/data/content/learning-path.json";

const classes = TAJWEED_COLORS.map((c) => c.cssClass);

describe("lesson links", () => {
  it("only link classes that the text uses, to lessons that exist", () => {
    const lessons = learningPath.modules.map((m) => `/learn/${m.id}`);
    for (const [cssClass, route] of Object.entries(TAJWEED_RULE_LINKS)) {
      expect(classes).toContain(cssClass);
      expect(lessons).toContain(route.split("#")[0]);
    }
  });

  it("leaves out the four classes that belong to no single lesson", () => {
    expect(classes.filter((c) => getLessonLinkForClass(c) === null).sort()).toEqual([
      "ham_wasl",
      "idgham_mutajanisayn",
      "idgham_mutaqaribayn",
      "slnt",
    ]);
  });
});
