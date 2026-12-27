import { usePlayer } from "@/hooks/usePlayer";
import { fetchSegments } from "./audio-api";
import { canAlign, rangeBounds } from "./follow-along";
import { voiceFor } from "./reciters";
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
  /** How many times. */
  count?: number;
}

/**
 * Plays some of a verse's words, cut out of the recitation. Clips of single words wouldn't do, because the
 * rules between two words are only heard when they're read together. It's the whole verse when the reciter
 * has no timings.
 */
export async function playPart(
  { surah, ayah, surahName, first, last = first, words, count }: Part,
  { reciter, playbackSpeed }: Pick<UserSettings, "reciter" | "playbackSpeed">,
): Promise<void> {
  // The words are cut out of the recording that will be played, which is somebody else's where his is no good.
  const voice = voiceFor(surah, ayah, reciter);
  const segments = first === undefined ? null : await fetchSegments(surah, ayah, voice);
  const part = segments && canAlign(segments.length, words) ? rangeBounds(segments, first!, last!) : null;
  usePlayer.getState().playVerse(surah, ayah, { reciter, speed: playbackSpeed, surahName, part: part && { ...part, count } });
}
