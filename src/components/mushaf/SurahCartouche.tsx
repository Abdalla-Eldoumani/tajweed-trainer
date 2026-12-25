"use client";

import { ArabicText } from "@/components/ui/ArabicText";
import { useTranslation } from "@/lib/i18n";
import { toArabicIndic } from "@/lib/utils";
import type { SurahHeader } from "@/lib/types";

interface SurahCartoucheProps {
  surah: SurahHeader;
}

export function SurahCartouche({ surah }: SurahCartoucheProps) {
  const { t, isAr } = useTranslation();
  const place = t(surah.revelationPlace === "madinah" ? "mushaf.revealedIn.madinah" : "mushaf.revealedIn.makkah");
  const verses = t("mushaf.versesCount").replace("{count}", isAr ? toArabicIndic(surah.versesCount) : String(surah.versesCount));
  const details = isAr ? [verses, place].join("، ") : [surah.nameSimple, verses, place].join(", ");

  return (
    <div className="surah-cartouche">
      <ArabicText
        text={`سورة ${surah.nameArabic}`}
        quran
        size="lg"
        className="text-primary dark:text-primary-light block"
      />
      <p dir={isAr ? "rtl" : "ltr"} className="font-body text-sm text-text-muted mt-1">
        {details}
      </p>
    </div>
  );
}
