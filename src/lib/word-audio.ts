// One word at a time, read slowly. The clips are Quran.com's word by word recordings.

import { usePlayer } from "@/hooks/usePlayer";
import { toSafeAudioUrl } from "./media-url";

let clip: HTMLAudioElement | null = null;

export function wordAudioUrl(surah: number, ayah: number, word: number): string | null {
  const name = [surah, ayah, word].map((n) => String(n).padStart(3, "0")).join("_");
  return toSafeAudioUrl(`wbw/${name}.mp3`, "https://audio.qurancdn.com/");
}

/** Plays words of a verse one after the other. A verse that's playing pauses first. */
export function playWords(surah: number, ayah: number, first: number, last = first): void {
  const player = usePlayer.getState();
  if (player.status === "playing" || player.status === "loading") player.pause();
  clip ??= new Audio();
  const own = clip;
  const play = (word: number) => {
    const url = wordAudioUrl(surah, ayah, word);
    if (!url) return;
    own.onended = word < last ? () => play(word + 1) : null;
    own.src = url;
    own.play().catch(() => {});
  };
  play(first);
}

export function stopWords(): void {
  clip?.pause();
}
