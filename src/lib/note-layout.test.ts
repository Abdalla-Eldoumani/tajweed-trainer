import { describe, expect, it } from "vitest";
import { balance, fitVerse, placeNotes, type NoteBox, type NotePlace } from "./note-layout";

const at = (x: number, width: number): NoteBox => ({ xs: [x], width });

/** Everything that would look wrong about a set of placed notes. */
function faults(notes: NoteBox[], places: NotePlace[], lineWidth: number): string[] {
  const out: string[] = [];
  const span = (i: number) => {
    const { xs, width } = notes[i];
    const { left } = places[i];
    return xs.length > 1 ? [Math.min(left, xs[0]), Math.max(left + width, xs[xs.length - 1])] : [left, left + width];
  };
  places.forEach((a, i) => {
    const [from, to] = span(i);
    if (a.left < 0 || a.left + notes[i].width > lineWidth + 0.01) out.push(`${i} leaves the line`);
    if (notes[i].xs.every((x) => x < a.left || x > a.left + notes[i].width) && notes[i].xs.length === 1) out.push(`${i} misses its letter`);
    places.forEach((b, j) => {
      if (i === j) return;
      const [otherFrom, otherTo] = span(j);
      if (i < j && a.row === b.row && from < otherTo && otherFrom < to) out.push(`${i} touches ${j}`);
      // The thin lines of a lower note pass the rows above it.
      if (a.row > b.row && notes[i].xs.some((x) => x > otherFrom && x < otherTo)) out.push(`${i} crosses ${j}`);
    });
  });
  return out;
}

describe("placeNotes", () => {
  it("centres a note under its letter", () => {
    expect(placeNotes([at(100, 40)], 200)).toEqual([{ left: 80, row: 0 }]);
  });

  it("centres a note under the middle of its letters", () => {
    expect(placeNotes([{ xs: [60, 100], width: 40 }], 200)).toEqual([{ left: 60, row: 0 }]);
  });

  it("keeps a note at the edge inside the line", () => {
    const notes = [at(8, 60), at(195, 60)];
    expect(faults(notes, placeNotes(notes, 200)!, 200)).toEqual([]);
  });

  it("slides two close notes apart before it opens a second row", () => {
    const places = placeNotes([at(100, 50), at(145, 50)], 300)!;
    expect(places.map((p) => p.row)).toEqual([0, 0]);
  });

  it("opens a second row when they can't stand side by side", () => {
    const notes = [at(100, 60), at(112, 60), at(126, 60)];
    const places = placeNotes(notes, 300)!;
    expect(new Set(places.map((p) => p.row)).size).toBeGreaterThan(1);
    expect(faults(notes, places, 300)).toEqual([]);
  });

  it("says so when there's no room", () => {
    const notes = Array.from({ length: 12 }, (_, i) => at(10 + i * 8, 70));
    expect(placeNotes(notes, 110)).toBeNull();
  });

  it("never lets notes touch or lines cross, over 300 made-up lines", () => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let placed = 0;
    for (let round = 0; round < 300; round++) {
      const width = 300 + random() * 900;
      const notes = Array.from({ length: 1 + Math.floor(random() * 10) }, () => {
        const x = random() * width;
        const other = x + 20 + random() * 60;
        return { xs: random() < 0.25 && other < width ? [x, other] : [x], width: 30 + random() * 70 };
      });
      const places = placeNotes(notes, width);
      if (!places) continue;
      placed++;
      expect(faults(notes, places, width)).toEqual([]);
    }
    expect(placed).toBeGreaterThan(150);
  });
});

describe("balance", () => {
  it("keeps the lines about as wide as each other", () => {
    expect(balance([3, 3, 3, 3], 2, 0)).toEqual([2, 2]);
    expect(balance([6, 1, 1, 1, 3], 2, 0)).toEqual([1, 4]);
  });
});

describe("fitVerse", () => {
  it("fills one line when the letters are big enough that way", () => {
    expect(fitVerse([2, 3, 5], 1000, 60, 200, 0)).toEqual({ lines: [3], size: 100 });
  });

  it("takes another line rather than going under the smallest size", () => {
    const { lines, size } = fitVerse([3, 3, 3, 3], 300, 34, 100, 0);
    expect(lines).toEqual([2, 2]);
    expect(size).toBe(50);
  });

  it("stops at the largest size", () => {
    expect(fitVerse([1], 1000, 30, 96, 0).size).toBe(96);
  });
});
