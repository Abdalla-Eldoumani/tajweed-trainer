"use client";

import { useEffect, useState } from "react";
import { usePlayer } from "@/hooks/usePlayer";
import { useSettings } from "@/hooks/useSettings";
import { useTranslation } from "@/lib/i18n";
import { subscribeProgressChanged } from "@/lib/progress-events";
import { getBundledChaptersIndex } from "@/lib/quran-api";
import { getPlayerResume } from "@/lib/storage";
import { surahName, toArabicIndic } from "@/lib/utils";
import type { PlayerResume } from "@/lib/types";

/** Where the last recitation stopped, while nothing is playing. */
export function StoppedListening() {
  const { t, isAr } = useTranslation();
  const { settings } = useSettings();
  const idle = usePlayer((s) => s.status === "idle");
  const [resume, setResume] = useState<PlayerResume | null>(null);
  useEffect(() => {
    setResume(getPlayerResume());
    return subscribeProgressChanged(() => setResume(getPlayerResume()));
  }, []);
  if (!idle || !resume) return null;

  const surah = getBundledChaptersIndex().find(({ number }) => number === resume.surah);
  const name = surah ? surahName(surah, isAr) : "";
  const ref = `${resume.surah}:${resume.ayah}`;
  return (
    <p>
      {t("read.stoppedListening")
        .replace("{surah}", name)
        .replace("{ref}", isAr ? toArabicIndic(ref) : ref)}{" "}
      <button
        type="button"
        className="link"
        onClick={() => usePlayer.getState().playVerse(resume.surah, resume.ayah, { reciter: resume.reciter, speed: settings.playbackSpeed, surahName: name || null })}
      >
        {t("read.goOn")}
      </button>
    </p>
  );
}
