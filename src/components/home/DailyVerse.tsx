"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { NotedVerse } from "@/components/quran/NotedVerse";
import { PlayVerse } from "@/components/ui/PlayVerse";
import { useLitWord } from "@/hooks/useLitWord";
import { useSettings } from "@/hooks/useSettings";
import { useSmall } from "@/hooks/useSmall";
import { isInked } from "@/lib/glyphs";
import { useTranslation } from "@/lib/i18n";
import { DAILY_VERSES } from "@/lib/daily-verses";
import { quotedVerse } from "@/lib/quoted-verses";
import { getRecitation, reciterName } from "@/lib/reciters";
import { formatSurahReference } from "@/lib/utils";
import surahIndex from "@/data/content/surah-index.json";
import type { SurahHeader } from "@/lib/types";

const INDEX = surahIndex as SurahHeader[];

function dayOfYear(d: Date): number {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d.getTime() - start.getTime()) / 86_400_000);
}

export function DailyVerse() {
  const { t, lang, isAr } = useTranslation();
  const { settings } = useSettings();
  const [verseKey, setVerseKey] = useState<string | null>(null);
  const small = useSmall();

  // After mount, because the page was built on some other day.
  useEffect(() => setVerseKey(DAILY_VERSES[dayOfYear(new Date()) % DAILY_VERSES.length]), []);

  const verse = useMemo(() => (verseKey ? quotedVerse(verseKey) : undefined), [verseKey]);
  const [surah, ayah] = (verseKey ?? "0:0").split(":").map(Number);
  // The last glyph is the verse's number.
  const lit = useLitWord(surah, ayah, (verse?.words.length ?? 0) - 1);
  if (!verse) return null;

  const name = INDEX[surah - 1];
  const reciter = getRecitation(settings.reciter);

  return (
    <>
      <div className={HEIGHT}>
        <NotedVerse
          page={verse.page}
          words={verse.words}
          texts={verse.texts}
          markup={verse.markup}
          min={42}
          max={128}
          noteSize={small ? 17 : 20}
          notes={isInked}
          spread
          drop
          lit={lit}
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <PlayVerse surah={surah} ayah={ayah} surahName={isAr ? name.nameArabic : name.nameSimple} variant="solid" />
        <p>
          {formatSurahReference({ en: name.nameSimple, ar: name.nameArabic }, surah, ayah, lang)}
          {reciter && <span className="text-soft">{t("home.readBy").replace("{name}", reciterName(reciter, isAr))}</span>}
        </p>
        <Link href={`/mushaf/page/${verse.page}?v=${verseKey}`} className="link inline-flex min-h-tap items-center lg:ms-auto">
          {t("home.openInMushaf")}
        </Link>
      </div>
    </>
  );
}

// Room for the tallest of the verses, so the page under it stays where it is.
const HEIGHT = "flex min-h-[26rem] flex-col justify-center py-4 sm:min-h-[20rem]";
