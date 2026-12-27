// The whole mushaf as a small drawing: the lines of every page, and the place on them where each verse ends.

import type { GlyphPage } from "./glyphs";
import { setPage } from "./mushaf-page";

/** Lengths are in hundredths of the page's width, from the right, where a line begins. */
export interface MapPage {
  /** How far each line stands in from both edges, which is 0 for a full one. NAME and BASMALA have no verse on them. */
  lines: number[];
  /** For each verse, 100 times the line it ends on plus how far along that line. */
  ends: number[];
}

export const NAME = -1;
export const BASMALA = -2;

export function mapPage(page: GlyphPage): MapPage {
  const { lines, full } = setPage(page, {});
  const ends: number[] = [];
  const insets = lines.map((line, i) => {
    if (line.kind !== "words") return line.kind === "surah" ? NAME : BASMALA;
    const width = line.words.reduce((sum, { glyph }) => sum + glyph.width, line.space * (line.words.length - 1));
    const inset = (full - width) / 2;
    let along = inset;
    for (const { glyph, marker } of line.words) {
      along += glyph.width;
      if (marker) ends.push(100 * i + hundredths(along / full));
      along += line.space;
    }
    return hundredths(inset / full);
  });
  return { lines: insets, ends };
}

const hundredths = (part: number) => Math.round(100 * Math.max(0, part));

/** A piece of a line, from one hundredth of the width to another. */
export type Stroke = [line: number, from: number, to: number];

/** The lines from the end of one verse to the end of another, both counted from 0 on this page. -1 is the top. */
export function strokes({ lines, ends }: MapPage, after: number, upto: number): Stroke[] {
  const from = after < 0 ? 0 : ends[after];
  const to = ends[upto];
  const drawn: Stroke[] = [];
  for (let line = Math.floor(from / 100); line < lines.length && line * 100 < to; line++) {
    const inset = lines[line];
    if (inset < 0) continue;
    const start = Math.max(inset, from - 100 * line);
    const end = Math.min(100 - inset, to - 100 * line);
    if (end > start) drawn.push([line, start, end]);
  }
  return drawn;
}

let loading: Promise<MapPage[]> | null = null;

export function loadMap(): Promise<MapPage[]> {
  loading ??= fetch("/mushaf/map").then((response) => {
    if (!response.ok) throw new Error(`No map: ${response.status}`);
    return response.json();
  });
  // A failed load shouldn't stick.
  loading.catch(() => (loading = null));
  return loading;
}
