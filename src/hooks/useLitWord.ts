"use client";

import { useEffect, useState } from "react";
import { fetchSegments, type WordSegment } from "@/lib/audio-api";
import { canAlign } from "@/lib/follow-along";
import { usePlayer } from "./usePlayer";

/**
 * Which word of a verse is being recited, counted from 0. Null while the verse isn't playing, or when the
 * reciter's timings don't fit its words. A word stays lit until the next one starts, and through a pause with
 * `held`.
 */
export function useLitWord(surah: number, ayah: number, words: number, held = false): number | null {
  const playing = usePlayer((s) => {
    const current = s.queue[s.index];
    const on = held ? s.status !== "idle" : s.status === "playing";
    return on && current?.surah === surah && current.ayah === ayah;
  });
  // Only the verse that's playing reads the time, so the others don't render on every tick.
  const ms = usePlayer((s) => (playing ? s.currentTime * 1000 : 0));
  const voice = usePlayer((s) => s.voice);
  const [segments, setSegments] = useState<WordSegment[] | null>(null);

  useEffect(() => {
    if (!playing) return;
    let alive = true;
    fetchSegments(surah, ayah, voice).then((found) => alive && setSegments(found));
    return () => {
      alive = false;
    };
  }, [playing, surah, ayah, voice]);

  if (!playing || !segments || !canAlign(segments.length, words)) return null;
  const at = segments.findLastIndex(([, , start]) => start <= ms);
  return at === -1 ? null : at;
}
