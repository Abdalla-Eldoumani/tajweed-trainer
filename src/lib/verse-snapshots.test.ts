import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getVerseSnapshot, getVerseSnapshotByKey } from "@/lib/verse-snapshots";

// Every verse a lesson cites has stored markup, so its colours show offline.
const CONTENT_DIR = join(process.cwd(), "src", "data", "content");
const CONTENT: unknown[] = readdirSync(CONTENT_DIR)
  .filter((f) => f.endsWith(".json") && f !== "surah-index.json" && f !== "learning-path.json")
  .map((f) => JSON.parse(readFileSync(`${CONTENT_DIR}/${f}`, "utf8")) as unknown);

function collectKeys(node: unknown, out: Set<string>): void {
  if (Array.isArray(node)) {
    for (const item of node) collectKeys(item, out);
    return;
  }
  if (node && typeof node === "object") {
    const rec = node as Record<string, unknown>;
    if (typeof rec.surah === "number" && typeof rec.ayah === "number") {
      out.add(`${rec.surah}:${rec.ayah}`);
    }
    for (const value of Object.values(rec)) collectKeys(value, out);
  }
}

const citedKeys = (() => {
  const keys = new Set<string>();
  for (const file of CONTENT) collectKeys(file, keys);
  return [...keys];
})();

describe("lesson-coloring snapshot coverage", () => {
  it("the lesson content cites verses to snapshot", () => {
    expect(citedKeys.length).toBeGreaterThan(0);
  });

  it("every cited lesson verse has a non-empty tajweed snapshot with real <tajweed> markup", () => {
    const problems: string[] = [];
    for (const key of citedKeys) {
      const snap = getVerseSnapshotByKey(key);
      if (!snap || typeof snap.tajweedHtml !== "string" || snap.tajweedHtml.length === 0) {
        problems.push(`${key} (missing/empty)`);
        continue;
      }
      if (!/<tajweed\b/.test(snap.tajweedHtml)) problems.push(`${key} (no <tajweed> markup)`);
    }
    expect(problems, problems.join(", ")).toEqual([]);
  });

  it("getVerseSnapshot(surah, ayah) matches getVerseSnapshotByKey for a cited verse", () => {
    const [surahStr, ayahStr] = citedKeys[0].split(":");
    expect(getVerseSnapshot(Number(surahStr), Number(ayahStr))).toBe(getVerseSnapshotByKey(citedKeys[0]));
  });
});
