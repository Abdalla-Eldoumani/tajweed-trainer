"use client";

import { PauseIcon, PlayIcon } from "@/components/ui/icons";
import { usePlayer } from "@/hooks/usePlayer";
import { useSettings } from "@/hooks/useSettings";
import { useTranslation } from "@/lib/i18n";
import { playPart } from "@/lib/play-part";
import type { ReciterId } from "@/lib/types";
import { cn } from "@/lib/utils";

interface PlayWordsProps {
  surah: number;
  ayah: number;
  surahName?: string | null;
  /** Positions in the verse, counted from 0. The whole verse without them. */
  first?: number;
  last?: number;
  /** How many words the verse has. */
  words: number;
  label: string;
  /** Only the words, for the second choice beside another button. It doesn't turn into a pause button. */
  quiet?: boolean;
  /** Somebody else than the reader's own reciter. */
  reciter?: ReciterId;
  className?: string;
}

export function PlayWords({ label, quiet, reciter, className, ...part }: PlayWordsProps) {
  const { settings } = useSettings();
  const { t } = useTranslation();
  const playing = usePlayer((s) => {
    const current = s.queue[s.index];
    return !quiet && (s.status === "playing" || s.status === "loading") && current?.surah === part.surah && current.ayah === part.ayah;
  });

  return (
    <button
      type="button"
      onClick={() => (playing ? usePlayer.getState().pause() : void playPart(part, reciter ? { ...settings, reciter } : settings))}
      className={cn("inline-flex min-h-tap items-center gap-2.5 underline decoration-1 underline-offset-[0.22em] hover:decoration-2 print:hidden", className)}
    >
      {!quiet && (playing ? <PauseIcon /> : <PlayIcon />)}
      {playing ? t("player.pause") : label}
    </button>
  );
}
