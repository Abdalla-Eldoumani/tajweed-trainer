"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AudioPlayer } from "@/components/ui/AudioPlayer";
import { QuranFrame } from "@/components/ui/QuranFrame";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TajweedFollowText } from "@/components/ui/TajweedFollowText";
import { RulesInVerse } from "@/components/learn/ColorLegend";
import { useFollowAlong } from "@/hooks/useFollowAlong";
import { useTranslation } from "@/lib/i18n";
import { wordCount } from "@/lib/follow-along";
import { getSnapshotKeys, getVerseSnapshotByKey } from "@/lib/verse-snapshots";
import { pageForVerse } from "@/lib/navigation";
import { formatSurahReference } from "@/lib/utils";
import surahIndex from "@/data/content/surah-index.json";
import type { SurahHeader } from "@/lib/types";

const INDEX = surahIndex as SurahHeader[];

function dayOfYear(d: Date): number {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d.getTime() - start.getTime()) / 86_400_000);
}

export function DailyVerse() {
  const { t, lang } = useTranslation();
  const playing = useFollowAlong();
  const [verseKey, setVerseKey] = useState<string | null>(null);

  // After mount, because the page was built on some other day.
  useEffect(() => {
    const keys = getSnapshotKeys();
    setVerseKey(keys[dayOfYear(new Date()) % keys.length]);
  }, []);

  const verse = verseKey ? getVerseSnapshotByKey(verseKey) : undefined;
  if (!verseKey || !verse) return null;

  const [surah, ayah] = verseKey.split(":").map(Number);
  const meta = INDEX.find((s) => s.number === surah);
  const isPlaying = playing.verseKey === verseKey;

  return (
    <>
      <SectionHeading className="mb-3">{t("home.dailyVerse")}</SectionHeading>
      <QuranFrame>
        <p className="text-center">
          <TajweedFollowText
            tajweedHtml={verse.tajweedHtml}
            activeIdx={isPlaying ? playing.activeIdx : -1}
            segmentCount={isPlaying ? wordCount(playing.segments ?? []) : 0}
            size="xl"
          />
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4">
          <AudioPlayer surah={surah} ayah={ayah} compact />
          <span className="text-small text-text-muted">
            {meta && formatSurahReference({ en: meta.nameSimple, ar: meta.nameArabic }, surah, ayah, lang)}
          </span>
          <Link
            href={`/mushaf/page/${pageForVerse(surah, ayah)}?v=${verseKey}`}
            className="ms-auto inline-flex items-center min-h-[44px] text-small text-primary dark:text-primary-light underline underline-offset-4 decoration-border hover:decoration-current"
          >
            {t("lesson.openInReader")}
          </Link>
        </div>
      </QuranFrame>
      <div className="mt-3">
        <RulesInVerse tajweedHtml={verse.tajweedHtml} />
      </div>
    </>
  );
}
