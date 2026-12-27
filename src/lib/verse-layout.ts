// Sets a verse in lines with its notes. Everything is worked out from the widths in the glyph data, so the
// page never has to be measured and nothing moves when the font arrives.

import type { GlyphWord, InkedPart } from "./glyphs";
import { fitVerse, placeNotes } from "./note-layout";

/** From the top of a line down to the baseline, in em. .q-word::before in globals.css is this tall. */
export const ABOVE = 1.35;
/** Between two words, in em. The glyphs carry most of their own space. */
export const SPACE = 0.1;

export interface PlacedNote {
  /** Index of the word it belongs to. */
  word: number;
  parts: InkedPart[];
  text: string;
  /** One thin line for each letter: where it stands and where it starts. */
  lines: { x: number; from: number }[];
  /** Top of the note's words, where the lines end. */
  top: number;
  left: number;
}

export interface VerseLine {
  /** Index of its first word. */
  start: number;
  words: number;
  /** Between two words, in em. */
  space: number;
  height: number;
  notes: PlacedNote[];
  /** Notes that there was no room for. */
  dropped: number;
}

export interface VerseLayout {
  size: number;
  lines: VerseLine[];
  /** Notes that there was no room for. */
  dropped: number;
}

export interface VerseLayoutOptions {
  width: number;
  /** Smallest and largest letters, in px. */
  min: number;
  max: number;
  /** Size of the notes' own letters, in px. */
  noteSize: number;
  /** Spread each line to the full width when it's nearly that wide already. */
  spread?: boolean;
  /** Where a shorter line stands. The start is the right, where Arabic begins. */
  align?: "center" | "start";
  /** The words for a part, or null to leave it without a note. */
  noteFor?: (part: InkedPart, word: number) => string | null;
  measure: (text: string) => number;
  /**
   * How much of its glyph's width each word takes when it's drawn as text. The letters are in the same order there
   * and stand closer together, so the thin lines move in with them.
   */
  filled?: readonly number[] | null;
}

// One more line makes the letters larger, and past this size the verse gets too tall for the page.
const TALL = 96;

/** Sets the verse in as few lines as it can, or in one more when a note would be left out. */
export function layOutVerse(words: readonly GlyphWord[], options: VerseLayoutOptions): VerseLayout {
  const fewest = setIn(1, words, options);
  if (fewest.dropped === 0 || fewest.lines.length === words.length) return fewest;
  const more = setIn(fewest.lines.length + 1, words, options);
  return more.dropped < fewest.dropped && more.size <= TALL ? more : fewest;
}

function setIn(least: number, words: readonly GlyphWord[], options: VerseLayoutOptions): VerseLayout {
  const { width, min, max, spread } = options;
  const { size, lines } = fitVerse(words.map((word) => word.width), width, min, max, SPACE, least);
  const full = width / size;

  let start = 0;
  const set = lines.map((count) => {
    const own = words.slice(start, start + count);
    const natural = own.reduce((sum, word) => sum + word.width, 0);
    const space = spread && count > 1 && natural / full > 0.8 ? (full - natural) / (count - 1) : SPACE;
    const line = layOutLine(own, { ...options, start, size, space });
    start += count;
    return line;
  });
  return { size, lines: set, dropped: set.reduce((sum, { dropped }) => sum + dropped, 0) };
}

export interface LineOptions extends Pick<VerseLayoutOptions, "width" | "noteSize" | "align" | "noteFor" | "measure" | "filled"> {
  /** Letter size in px. */
  size: number;
  /** Between two words, in em. */
  space: number;
  /** Index of the first word. The notes count from there. */
  start?: number;
}

/** One line of words with its notes under it. */
export function layOutLine(words: readonly GlyphWord[], options: LineOptions): VerseLine {
  const { width, size, noteSize, space, start = 0, align = "center", noteFor, measure, filled } = options;
  const natural = words.reduce((sum, word) => sum + word.width, 0);
  const free = width / size - natural - space * (words.length - 1);

  const baseline = ABOVE * size;
  let edge = width - (align === "center" ? (free / 2) * size : 0);
  const found: Found[] = [];
  words.forEach((word, i) => {
    edge -= word.width * size;
    for (const part of word.parts) {
      const text = noteFor?.(part, start + i);
      if (!text) continue;
      const middle = word.width / 2;
      const x = middle + (part.x - middle) * (filled?.[start + i] ?? 1);
      const line = { x: edge + x * size, from: baseline + part.y * size + 5 };
      const before = found.at(-1);
      // Neighbours in one word that say the same share one note.
      if (before?.word === start + i && before.text === text) {
        before.parts.push(part);
        before.lines.push(line);
      } else {
        found.push({ word: start + i, parts: [part], text, lines: [line] });
      }
    }
    edge -= space * size;
  });

  const depth = Math.max(...words.map((word) => word.depth));
  const notes = arrange(found, width, measure);
  const rowHeight = Math.round(noteSize * 1.2);
  const top = baseline + Math.max(depth * size, 0.3 * size) + Math.max(14, size * 0.2);
  const rows = 1 + Math.max(...notes.map((note) => note.row));
  return {
    start,
    words: words.length,
    space,
    height: notes.length > 0 ? top + rows * rowHeight : baseline + Math.max(depth, 0.5) * size,
    notes: notes.map(({ row, ...note }) => ({ ...note, top: top + row * rowHeight })),
    dropped: found.length - notes.length,
  };
}

type Found = Omit<PlacedNote, "top" | "left">;

/** Finds room for every note, or for as many as fit when a line is too full. */
function arrange(found: Found[], width: number, measure: (text: string) => number) {
  let kept = found;
  while (kept.length > 0) {
    const boxes = kept.map(({ lines, text }) => ({ xs: lines.map(({ x }) => x).reverse(), width: measure(text) }));
    const places = placeNotes(boxes, width);
    if (places) return kept.map((note, i) => ({ ...note, ...places[i] }));
    kept = withoutTheMostCrowded(kept);
  }
  return [];
}

// Heavy and silent letters come up most and are the easiest to see without a word, so they go first.
function withoutTheMostCrowded(notes: Found[]): Found[] {
  const common = notes.filter(({ parts: [{ ink }] }) => ink === "heavy" || ink === "silent");
  const at = (note: Found) => note.lines[0].x;
  const nearest = (note: Found) => Math.min(...notes.filter((other) => other !== note).map((other) => Math.abs(at(other) - at(note))));
  const crowded = (common.length > 0 ? common : notes).reduce((a, b) => (nearest(b) < nearest(a) ? b : a));
  return notes.filter((note) => note !== crowded);
}
