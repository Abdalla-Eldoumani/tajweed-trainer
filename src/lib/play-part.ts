import { usePlayer } from "@/hooks/usePlayer";
import { fetchSegments } from "./audio-api";
import { canAlign, rangeBounds } from "./follow-along";
import type { UserSettings } from "./types";

interface Part {
  surah: number;
  ayah: number;
  surahName?: string | null;
  /** Positions of the words, counted from 0. The whole verse without them. */
  first?: number;
  last?: number;
  /** How many words the verse has. */
  words: number;
}

/**
 * Plays some of a verse's words, cut out of the recitation. Clips of single words wouldn't do, because the
 * rules between two words are only heard when they're read together. It's the whole verse when the reciter
 * has no timings.
 */
export async function playPart(
  { surah, ayah, surahName, first, last = first, words }: Part,
  { reciter, playbackSpeed }: Pick<UserSettings, "reciter" | "playbackSpeed">,
): Promise<void> {
  const segments = first === undefined ? null : await fetchSegments(surah, ayah, reciter);
  const part = segments && canAlign(segments.length, words) ? rangeBounds(segments, first!, last!) : null;
  usePlayer.getState().playVerse(surah, ayah, { reciter, speed: playbackSpeed, surahName, part });
}
