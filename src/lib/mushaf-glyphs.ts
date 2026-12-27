// Only for the server. The words of every page as the fonts draw them, written by scripts/mushaf-glyphs.py.
// next.config.mjs sends the file along with the routes that read it.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { RawPage } from "./glyphs";

let lines: string[] | null = null;

/** A page's line of the file. */
export function glyphLine(page: number): string {
  lines ??= readFileSync(join(process.cwd(), "src/data/mushaf-glyphs.jsonl"), "utf8").trimEnd().split("\n");
  return lines[page - 1];
}

export const rawGlyphPage = (page: number): RawPage => JSON.parse(glyphLine(page));
