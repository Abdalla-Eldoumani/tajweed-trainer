// What plays next, kept apart from the player so it can be tested without a browser.

export interface QueueItem {
  surah: number;
  ayah: number;
}

// Both ends included, and either may come first.
export function buildRangeQueue(surah: number, from: number, to: number): QueueItem[] {
  const s = Math.max(1, Math.floor(surah));
  let lo = Math.max(1, Math.floor(from));
  let hi = Math.max(1, Math.floor(to));
  if (lo > hi) {
    const tmp = lo;
    lo = hi;
    hi = tmp;
  }
  const q: QueueItem[] = [];
  for (let a = lo; a <= hi; a++) q.push({ surah: s, ayah: a });
  return q;
}

// The first time a verse appears is the one that stays.
export function dedupeQueue(items: QueueItem[]): QueueItem[] {
  const seen = new Set<string>();
  const out: QueueItem[] = [];
  for (const it of items) {
    const key = `${it.surah}:${it.ayah}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ surah: it.surah, ayah: it.ayah });
  }
  return out;
}

export interface EndedSnapshot {
  repeatOne: number;
  repeatsDone: number;
  repeatRange: { from: number; to: number; count: number } | null;
  rangeLoopsDone: number;
  loopSelection: boolean;
  mode: "single" | "continuous";
  index: number;
  queueLength: number;
  currentAyah: number;
  sleepEndOfSurah: boolean;
}

export type EndedDecision =
  | { kind: "repeat-one" }
  | { kind: "advance"; index: number }
  | { kind: "loop-range"; index: number }
  | { kind: "loop-selection"; index: number }
  | { kind: "stop"; status: "paused" | "idle" };

// The first of these that applies wins.
export function nextAfterEnded(s: EndedSnapshot): EndedDecision {
  // One verse, again and again.
  if (s.repeatOne > 0 && s.repeatsDone + 1 < s.repeatOne) {
    return { kind: "repeat-one" };
  }

  // Part of a surah, `count` times. The queue is the whole surah, so ayah n sits at index n - 1.
  if (s.repeatRange) {
    const { from, to, count } = s.repeatRange;
    if (s.currentAyah < to && s.index < s.queueLength - 1) {
      return { kind: "advance", index: s.index + 1 };
    }
    if (s.rangeLoopsDone + 1 < count) {
      return { kind: "loop-range", index: Math.max(0, from - 1) };
    }
    return { kind: "stop", status: "idle" };
  }

  // The whole queue, round and round.
  if (s.loopSelection && s.queueLength > 0) {
    if (s.index < s.queueLength - 1) {
      return { kind: "advance", index: s.index + 1 };
    }
    return { kind: "loop-selection", index: 0 };
  }

  // On to the next verse, unless the player was asked to stop at the end.
  if (s.mode === "continuous" && s.index < s.queueLength - 1 && !s.sleepEndOfSurah) {
    return { kind: "advance", index: s.index + 1 };
  }

  return { kind: "stop", status: s.mode === "single" ? "paused" : "idle" };
}

// The last listen of a repeat loop stops instead of looping back, so nothing else counts it.
export function repeatOneJustCompleted(s: EndedSnapshot, d: EndedDecision): boolean {
  return d.kind === "stop" && s.repeatOne > 0;
}
