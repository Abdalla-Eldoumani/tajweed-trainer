"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { PlayIcon } from "@/components/ui/icons";
import { ReciterPick } from "@/components/ui/ReciterPick";
import { usePlayer } from "@/hooks/usePlayer";
import { useSettings } from "@/hooks/useSettings";
import { useTranslation } from "@/lib/i18n";
import { DEFAULT_RECITER_ID, RECITATIONS } from "@/lib/reciters";
import type { ReciterId } from "@/lib/types";

interface ReciterCompareProps {
  surah: number;
  ayah: number;
  surahName: string | null;
}

const another = (than: ReciterId): ReciterId =>
  than !== DEFAULT_RECITER_ID ? DEFAULT_RECITER_ID : (RECITATIONS.find(({ id }) => id !== than)?.id ?? than);

/** The same verse by two reciters, one after the other. */
export function ReciterCompare({ surah, ayah, surahName }: ReciterCompareProps) {
  const { t } = useTranslation();
  const { settings } = useSettings();
  const [reciters, setReciters] = useState<[ReciterId, ReciterId]>([settings.reciter, another(settings.reciter)]);

  return (
    <section className="space-y-2">
      <h3 className="text-h3 font-bold">{t("read.twoReciters")}</h3>
      <p className="text-soft">{t("recompare.hint")}</p>
      {([0, 1] as const).map((i) => (
        <div key={i} className="flex flex-wrap items-center gap-x-4">
          <Button
            variant="ghost"
            aria-label={t(i === 0 ? "recompare.playA" : "recompare.playB")}
            onClick={() => usePlayer.getState().playVerse(surah, ayah, { reciter: reciters[i], speed: settings.playbackSpeed, surahName })}
          >
            <PlayIcon />
          </Button>
          <ReciterPick
            value={reciters[i]}
            label={t(i === 0 ? "recompare.reciterA" : "recompare.reciterB")}
            onChange={(id) => setReciters(i === 0 ? [id, reciters[1]] : [reciters[0], id])}
          />
        </div>
      ))}
    </section>
  );
}
