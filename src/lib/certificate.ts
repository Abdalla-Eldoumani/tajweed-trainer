// A picture for somebody who knows a whole juz by heart, or who has read to the end of the mushaf: the pages
// themselves, small, with every line in ink. It has none of the Qur'an's words on it, and it never leaves the browser.

import { computeKhatmahPace } from "./khatmah";
import { countInScope, versesForJuz } from "./memorization-scope";
import { strokes, type MapPage } from "./mushaf-map";
import { pageForJuz, TOTAL_JUZ, TOTAL_MUSHAF_PAGES } from "./navigation";
import type { KhatmahPlan } from "./types";

/** The juz of which somebody knows every verse. */
export function getCompletedJuz(memorized: Set<string>): number[] {
  const done: number[] = [];
  for (let juz = 1; juz <= TOTAL_JUZ; juz++) {
    const verses = versesForJuz(juz);
    if (countInScope(memorized, verses) === verses.length) done.push(juz);
  }
  return done;
}

export function isKhatmahComplete(plan: KhatmahPlan, currentPage: number, today: string): boolean {
  return computeKhatmahPace(plan, currentPage, today).isComplete;
}

export interface Certificate {
  title: string;
  line: string;
  /** Whoever it's for, if they want it on there. */
  name: string;
  foot: string;
  /** The first page and the last. */
  pages: [number, number];
  dir: "ltr" | "rtl";
}

/** The pages of a juz, or all of them. */
export const pagesOf = (juz: number | null): [number, number] =>
  juz === null ? [1, TOTAL_MUSHAF_PAGES] : [pageForJuz(juz), juz < TOTAL_JUZ ? pageForJuz(juz + 1) - 1 : TOTAL_MUSHAF_PAGES];

export const CERTIFICATE = { width: 1600, height: 1130 };

const INK = "#111111";
const SOFT = "#4f4f4f";

/** `family` is the interface's own font, the way the stylesheet names it. */
export function drawCertificate(context: CanvasRenderingContext2D, certificate: Certificate, map: readonly MapPage[], family: string): void {
  const { width, height } = CERTIFICATE;
  const { title, line, name, foot, pages, dir } = certificate;
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);

  // The frame that the pages of the mushaf have.
  context.strokeStyle = INK;
  context.lineWidth = 3;
  context.strokeRect(40, 40, width - 80, height - 80);
  context.lineWidth = 1;
  context.strokeRect(52, 52, width - 104, height - 104);

  context.direction = dir;
  context.textAlign = "center";
  const write = (text: string, y: number, size: number, weight: number, colour = INK) => {
    context.fillStyle = colour;
    context.font = `${weight} ${size}px ${family}`;
    context.fillText(text, width / 2, y, width - 220);
  };
  write(title, 190, 118, 600);
  write(line, 256, 46, 400, SOFT);
  if (name) write(name, 338, 62, 500);
  write(foot, height - 100, 34, 400, SOFT);

  drawPages(context, map, pages, { top: name ? 392 : 330, bottom: height - 180 });
}

function drawPages(context: CanvasRenderingContext2D, map: readonly MapPage[], [first, last]: [number, number], { top, bottom }: { top: number; bottom: number }) {
  const count = last - first + 1;
  const across = CERTIFICATE.width - 300;
  // The number of columns that makes the pages largest. A page is 20 by 28, and the gaps are a fifth of its width.
  let best = { columns: 1, page: 0 };
  for (let columns = 1; columns <= count; columns++) {
    const page = Math.min(across / (columns * 1.2 - 0.2), (bottom - top) / (Math.ceil(count / columns) * 1.65 - 0.25));
    if (page > best.page) best = { columns, page };
  }
  const { columns, page } = { ...best, page: Math.min(best.page, 104) };
  const tall = page * 1.4;
  const rows = Math.ceil(count / columns);
  const block = rows * page * 1.65 - page * 0.25;
  const y0 = top + (bottom - top - block) / 2;
  const right = (CERTIFICATE.width + columns * page * 1.2 - page * 0.2) / 2;

  context.strokeStyle = INK;
  context.lineWidth = Math.max(0.7, (tall / 15) * 0.55);
  context.beginPath();
  for (let i = 0; i < count; i++) {
    const own = map[first + i - 1];
    const x = right - (i % columns) * page * 1.2;
    const y = y0 + Math.floor(i / columns) * page * 1.65;
    const lineHeight = tall / 15;
    const from = y + ((15 - own.lines.length) / 2 + 0.5) * lineHeight;
    for (const [line, start, end] of strokes(own, -1, own.ends.length - 1)) {
      context.moveTo(x - (start / 100) * page, from + line * lineHeight);
      context.lineTo(x - (end / 100) * page, from + line * lineHeight);
    }
  }
  context.stroke();
}
