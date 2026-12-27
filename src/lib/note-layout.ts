// Where the notes under a line of the Qur'an go. Plain arithmetic, so it can be tested without a browser.

export interface NoteBox {
  /** The letters it's joined to, in px from the left end of the line and in that order. */
  xs: readonly number[];
  /** How wide the note's words are. */
  width: number;
}

export interface NotePlace {
  left: number;
  row: number;
}

export interface NoteSpacing {
  /** Between two notes in one row. */
  gap?: number;
  /** Between a note and a thin line that passes it. */
  clear?: number;
  rows?: number;
}

const BEAM = 48;

/**
 * Puts every note under its letters, in as few rows as it takes. A note may slide sideways as long as it
 * still meets its thin line. Returns null when they don't fit.
 */
export function placeNotes(
  notes: readonly NoteBox[],
  lineWidth: number,
  { gap = 12, clear = 4, rows = 3 }: NoteSpacing = {},
): NotePlace[] | null {
  const order = notes.map((_, i) => i).sort((a, b) => notes[a].xs[0] - notes[b].xs[0]);
  // The space a note takes: its words, and the bar over them when it has more than one letter.
  const span = (i: number, left: number) => {
    const { xs, width } = notes[i];
    return xs.length > 1 ? [Math.min(left, xs[0]), Math.max(left + width, xs[xs.length - 1])] : [left, left + width];
  };
  let beam: { cost: number; at: NotePlace[]; ends: number[] }[] = [{ cost: 0, at: [], ends: new Array(rows).fill(-Infinity) }];

  for (const i of order) {
    const { xs, width } = notes[i];
    const first = xs[0];
    const end = xs[xs.length - 1];
    const inset = Math.min(6, width / 2);
    const last = lineWidth - width;
    if (last < 0) return null;
    // At the ends of the line a note stands flush with the edge.
    const lowest = Math.min(last, Math.max(0, first - width + inset));
    const highest = Math.max(lowest, Math.min(last, end - inset));
    const centred = (first + end - width) / 2;
    const next: typeof beam = [];

    for (const state of beam) {
      for (let row = 0; row < rows; row++) {
        const lefts = new Set(
          [centred, (centred + lowest) / 2, (centred + highest) / 2, lowest, highest, state.ends[row] + gap].map((left) =>
            Math.min(highest, Math.max(lowest, left)),
          ),
        );
        for (const left of lefts) {
          const [from, to] = span(i, left);
          if (from < state.ends[row] + gap - 0.01) continue;
          const free = state.at.every((place, j) => {
            if (row === place.row) return true;
            const [otherFrom, otherTo] = span(order[j], place.left);
            const passes = (lines: readonly number[], a: number, b: number) => lines.every((x) => x < a - clear || x > b + clear);
            return row > place.row ? passes(xs, otherFrom, otherTo) : passes(notes[order[j]].xs, from, to);
          });
          if (!free) continue;
          const ends = [...state.ends];
          ends[row] = to;
          next.push({ cost: state.cost + row * 18 + Math.abs(left - centred) * 0.4, at: [...state.at, { left, row }], ends });
        }
      }
    }
    if (next.length === 0) return null;
    beam = next.sort((a, b) => a.cost - b.cost).slice(0, BEAM);
  }

  const places: NotePlace[] = new Array(notes.length);
  order.forEach((i, k) => (places[i] = beam[0].at[k]));
  return places;
}

/** Splits words into `count` lines so that the widest line is as narrow as it can be. Returns words per line. */
export function balance(widths: readonly number[], count: number, space: number): number[] {
  const upto = [0];
  for (const width of widths) upto.push(upto[upto.length - 1] + width);
  const lineWidth = (from: number, to: number) => upto[to] - upto[from] + space * (to - from - 1);

  // best[n][to] is the widest line when the first `to` words take n lines.
  const best = [upto.map((_, to) => (to === 0 ? 0 : Infinity))];
  const from: number[][] = [[]];
  for (let n = 1; n <= count; n++) {
    best.push(new Array(widths.length + 1).fill(Infinity));
    from.push(new Array(widths.length + 1).fill(0));
    for (let to = n; to <= widths.length; to++) {
      for (let start = n - 1; start < to; start++) {
        const widest = Math.max(best[n - 1][start], lineWidth(start, to));
        if (widest < best[n][to]) {
          best[n][to] = widest;
          from[n][to] = start;
        }
      }
    }
  }
  const lines: number[] = [];
  for (let n = count, to = widths.length; n > 0; n--) {
    lines.unshift(to - from[n][to]);
    to = from[n][to];
  }
  return lines;
}

export interface Fit {
  /** Words on each line. */
  lines: number[];
  /** Letter size in px. */
  size: number;
}

/** The fewest lines, from `least` up, that keep the letters at `min` or above, and the largest size that still fits. */
export function fitVerse(widths: readonly number[], lineWidth: number, min: number, max: number, space: number, least = 1): Fit {
  for (let count = Math.min(least, widths.length); ; count++) {
    const lines = balance(widths, count, space);
    let at = 0;
    const widest = Math.max(
      ...lines.map((words) => {
        const line = widths.slice(at, at + words);
        at += words;
        return line.reduce((sum, width) => sum + width, 0) + space * (words - 1);
      }),
    );
    const size = Math.min(max, lineWidth / widest);
    if (size >= min || count >= widths.length) return { lines, size: Math.floor(size * 10) / 10 };
  }
}
