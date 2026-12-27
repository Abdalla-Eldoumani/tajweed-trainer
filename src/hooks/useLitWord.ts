"use client";

import { useEffect, useState } from "react";
import { fetchSegments, type WordSegment } from "@/lib/audio-api";
import { canAlign } from "@/lib/follow-along";
import { usePlayer } from "./usePlayer";

/**
 * Which word of a verse is being recited, counted from 0. Null while the verse isn't playing, or when the
 * reciter's timings don't fit its words. A word stays lit until the next one starts.
 */
export function useLitWord(surah: number, ayah: number, words: number): number | null {
  const playing = usePlayer((s) => {
    const current = s.queue[s.index];
    return s.status === "playing" && current?.surah === surah && current.ayah === ayah;
  });
  // Only the verse that's playing reads the time, so the others don't render on every tick.
  const ms = usePlayer((s) => (playing ? s.currentTime * 1000 : 0));
  const reciter = usePlayer((s) => s.reciter);
  const [segments, setSegments] = useState<WordSegment[] | null>(null);

  useEffect(() => {
    if (!playing) return;
    let alive = true;
    fetchSegments(surah, ayah, reciter).then((found) => alive && setSegments(found));
    return () => {
      alive = false;
    };
  }, [playing, surah, ayah, reciter]);

  if (!playing || !segments || !canAlign(segments.length, words)) return null;
  const at = segments.findLastIndex(([, , start]) => start <= ms);
  return at === -1 ? null : at;
}
