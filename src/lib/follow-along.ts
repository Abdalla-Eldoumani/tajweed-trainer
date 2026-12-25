// Whether a verse's audio timings fit its words, and the loop over part of a verse.

import type { WordSegment } from "@/lib/audio-api";

export function wordCount(segments: WordSegment[]): number {
  return segments.length;
}

// When the counts differ there's no telling which word is being said, and a light on
// the wrong word is worse than none.
export function canAlign(segmentCount: number, visualWordCount: number): boolean {
  return segmentCount > 0 && segmentCount === visualWordCount;
}

// The start/end ms for a sub-verse word range [startWord..endWord] inclusive, or
// null when an index is out of range or there are no segments. A reversed range
// is normalized (the caller's two pickers can be chosen in either order). The
// tuple is [startIdx, endIdxExcl, startMs, endMs], so the range's start time is
// the low word's startMs and its end time is the high word's endMs.
export function rangeBounds(
  segments: WordSegment[],
  startWord: number,
  endWord: number,
): { startMs: number; endMs: number } | null {
  if (segments.length === 0) return null;
  const lo = Math.min(startWord, endWord);
  const hi = Math.max(startWord, endWord);
  if (lo < 0 || hi >= segments.length) return null;
  return { startMs: segments[lo][2], endMs: segments[hi][3] };
}

// One iteration of the sub-verse loop, kept in-session by the player. count is
// the total number of passes the user asked for; done is how many have already
// finished. The audio element only fires onended at file end, so this is the
// stop-at-time seam: PlayerHost reads it in ontimeupdate to decide loop vs stop
// mid-verse without a second engine.
export interface SubVerseLoop {
  startMs: number;
  endMs: number;
  count: number;
  done: number;
}

export type SubVerseDecision =
  | { kind: "playing" }
  | { kind: "loop"; seekMs: number }
  | { kind: "stop" };

// The sub-verse loop decision at media time `ms` (the caller passes
// currentTime * 1000). While before the range end, keep playing. At or after the
// end, seek back to the start if more passes remain, else stop. A degenerate
// count (<= 0) is treated as a single pass that stops at the end, and an empty or
// inverted range (endMs <= startMs) stops immediately, so the loop can never run
// forever.
export function subVerseLoopDecision(loop: SubVerseLoop, ms: number): SubVerseDecision {
  if (loop.endMs <= loop.startMs) return { kind: "stop" };
  if (ms < loop.endMs) return { kind: "playing" };
  const passes = loop.count > 0 ? loop.count : 1;
  if (loop.done + 1 < passes) return { kind: "loop", seekMs: loop.startMs };
  return { kind: "stop" };
}
