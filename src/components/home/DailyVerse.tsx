"use client";

import { useMemo, useSyncExternalStore } from "react";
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

function verseOfToday(): string {
  const now = new Date();
  const day = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86_400_000);
  return DAILY_VERSES[day % DAILY_VERSES.length];
}
const never = () => () => {};

export function DailyVerse() {
  const { t, lang, isAr } = useTranslation();
  const { settings } = useSettings();
  // Only the browser knows what day it is. The page was built on another one.
  const verseKey = useSyncExternalStore(never, verseOfToday, () => null);
  const small = useSmall();

  const verse = useMemo(() => (verseKey ? quotedVerse(verseKey) : undefined), [verseKey]);
  const [surah, ayah] = (verseKey ?? "0:0").split(":").map(Number);
  // The last glyph is the verse's number.
  const lit = useLitWord(surah, ayah, (verse?.words.length ?? 0) - 1);
  if (!verse) return <div className={WHOLE_HEIGHT} />;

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
          first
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

// Room for nearly all of the verses, so the page under them stays where it is. The second is with the row under it.
const HEIGHT = "flex min-h-[26rem] flex-col justify-center py-4 lg:min-h-[20rem]";
const WHOLE_HEIGHT = "h-[36.7rem] sm:h-[32.25rem] lg:h-[22.75rem]";
