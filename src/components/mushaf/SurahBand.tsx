"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "@/lib/i18n";
import { toArabicIndic } from "@/lib/utils";
import type { SurahHeader } from "@/lib/types";

// The names as the Quran Foundation draws them. Each surah's number becomes its name in this font.
const NAMES = "https://verses.quran.foundation/fonts/quran/surah-names/v1/sura_names.woff2";

/** True once the font is here. Its letters are numbers until then. */
export function useSurahNames(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    document.fonts
      ?.load("20px sura_names", "001")
      .then((faces) => alive && faces.length > 0 && setReady(true))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return ready;
}

/** The ruled band over a surah: its name, and how many verses it has and where it was revealed at the two ends. */
export function SurahBand({ surah }: { surah: SurahHeader }) {
  const { t, isAr } = useTranslation();
  const drawn = useSurahNames();
  const verses = t("mushaf.versesCount").replace("{count}", isAr ? toArabicIndic(surah.versesCount) : String(surah.versesCount));
  const place = t(surah.revelationPlace === "madinah" ? "mushaf.revealedIn.madinah" : "mushaf.revealedIn.makkah");

  return (
    <div className="m-band" dir={isAr ? "rtl" : "ltr"} lang={isAr ? "ar" : "en"}>
      <style href="sura_names" precedence="page-font">
        {`@font-face{font-family:sura_names;src:url(${NAMES}) format("woff2");font-display:block}`}
      </style>
      <p className="px-4 text-small leading-none sm:px-6">{verses}</p>
      <h2 className="text-center" lang="ar" dir="rtl">
        {drawn ? (
          <>
            {/* Left to right, because the name's number and the word for surah are Latin letters to the browser. */}
            <span aria-hidden="true" dir="ltr" className="font-normal leading-none" style={{ fontFamily: "sura_names", fontSize: "0.92em" }}>
              {String(surah.number).padStart(3, "0")}
              {"\u00a0"}surah
            </span>
            <span className="sr-only">{`سورة ${surah.nameArabic}`}</span>
          </>
        ) : (
          <span className="font-bold leading-none" style={{ fontSize: "0.72em" }}>{`سورة ${surah.nameArabic}`}</span>
        )}
      </h2>
      <p className="px-4 text-end text-small leading-none sm:px-6">{place}</p>
    </div>
  );
}
