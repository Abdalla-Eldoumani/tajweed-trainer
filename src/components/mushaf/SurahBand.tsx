"use client";

import { SurahName } from "@/components/quran/SurahName";
import { useTranslation } from "@/lib/i18n";
import { toArabicIndic } from "@/lib/utils";
import type { SurahHeader } from "@/lib/types";

/** The ruled band over a surah: its name, and how many verses it has and where it was revealed at the two ends. */
export function SurahBand({ surah }: { surah: SurahHeader }) {
  const { t, isAr } = useTranslation();
  const verses = t("mushaf.versesCount").replace("{count}", isAr ? toArabicIndic(surah.versesCount) : String(surah.versesCount));

  return (
    <div className="m-band" dir={isAr ? "rtl" : "ltr"} lang={isAr ? "ar" : "en"}>
      <p className="px-4 text-small leading-none sm:px-6">{verses}</p>
      <h2 className="text-center leading-none">
        <SurahName surah={surah} full style={{ fontSize: "0.92em" }} />
      </h2>
      <p className="px-4 text-end text-small leading-none sm:px-6">{t(`mushaf.revealedIn.${surah.revelationPlace}`)}</p>
    </div>
  );
}
