"use client";

import { usePlayer } from "@/hooks/usePlayer";
import { useSettings } from "@/hooks/useSettings";
import { useTranslation } from "@/lib/i18n";
import type { ReciterId } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PauseIcon, PlayIcon } from "./icons";

interface PlayVerseProps {
  surah: number;
  ayah: number;
  surahName?: string | null;
  /** What the button says while the verse isn't playing. */
  label?: string;
  /** Somebody else than the reader's own reciter. */
  reciter?: ReciterId;
  variant?: "solid" | "plain";
  className?: string;
}

export function PlayVerse({ surah, ayah, surahName, label, reciter, variant = "plain", className }: PlayVerseProps) {
  const { settings } = useSettings();
  const { t } = useTranslation();
  const isThis = usePlayer((s) => {
    const current = s.queue[s.index];
    return current?.surah === surah && current.ayah === ayah;
  });
  const status = usePlayer((s) => s.status);
  const playing = isThis && (status === "playing" || status === "loading");

  const press = () => {
    const player = usePlayer.getState();
    if (isThis) player.toggle();
    else player.playVerse(surah, ayah, { reciter: reciter ?? settings.reciter, speed: settings.playbackSpeed, surahName: surahName ?? null });
  };

  return (
    <button
      type="button"
      onClick={press}
      className={cn(
        "inline-flex min-h-tap items-center gap-2.5 rounded leading-tight print:hidden",
        variant === "solid" ? "bg-ink px-5 font-medium text-paper transition-colors hover:bg-soft" : "underline decoration-1 underline-offset-[0.22em] hover:decoration-2",
        className,
      )}
    >
      {playing ? <PauseIcon /> : <PlayIcon />}
      {playing ? t("player.pause") : (label ?? t("player.playTheVerse"))}
    </button>
  );
}
