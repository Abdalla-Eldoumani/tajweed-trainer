import { describe, expect, it } from "vitest";
import snapshots from "@/data/verse-snapshots.json";
import learningPath from "@/data/content/learning-path.json";
import { quotedVerse } from "./quoted-verses";
import { INK_LESSONS, ruleFor, RULES } from "./rules";

const lessons = learningPath.modules.map(({ id }) => `/learn/${id}`);

describe("the rules", () => {
  it("name every class in the coloured text of the stored verses", () => {
    const classes = new Set(
      Object.values(snapshots).flatMap(({ tajweedHtml }) => Array.from(tajweedHtml.matchAll(/<tajweed class="?(\w+)/g), (m) => m[1])),
    );
    expect([...classes].filter((id) => !ruleFor(id))).toEqual([]);
  });

  it("have the ink that the mushaf prints them in", () => {
    const wrong: string[] = [];
    for (const key of Object.keys(snapshots)) {
      for (const { parts } of quotedVerse(key)!.words) {
        for (const { ink, rules } of parts) {
          // Where a noon merges or turns into a meem, the noon itself is grey and what's held after it is green.
          if (ink === "plain" || (ink === "silent" && (rules.includes("idgham_ghunnah") || rules.includes("iqlab")))) continue;
          for (const id of rules) if (ruleFor(id)?.ink !== ink) wrong.push(`${key} ${id} ${ink}`);
        }
      }
    }
    expect(wrong).toEqual([]);
  });

  it("only link to lessons that exist", () => {
    for (const { lesson } of RULES) if (lesson) expect(lessons).toContain(lesson.split("#")[0]);
    for (const lesson of Object.values(INK_LESSONS)) expect(lessons).toContain(lesson.split("#")[0]);
  });
});
