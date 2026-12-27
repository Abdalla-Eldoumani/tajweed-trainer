"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import type { SurahHeader } from "@/lib/types";

// The names as the Quran Foundation draws them. Each surah's number becomes its name in this font.
const NAMES = "https://verses.quran.foundation/fonts/quran/surah-names/v1/sura_names.woff2";

/** True once the font is here. Its letters are numbers until then. */
function useNamesFont(): boolean {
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

interface SurahNameProps {
  surah: Pick<SurahHeader, "number" | "nameArabic">;
  /** With the word for surah before it, as over the surah itself. */
  full?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** A surah's name in calligraphy, and in the site's own letters until that font is here. */
export function SurahName({ surah, full = false, className, style }: SurahNameProps) {
  const drawn = useNamesFont();
  const text = full ? `سورة ${surah.nameArabic}` : surah.nameArabic;
  return (
    <span lang="ar" dir="rtl" className={cn("inline-block whitespace-nowrap leading-none", className)} style={style}>
      <style href="sura_names" precedence="page-font">
        {`@font-face{font-family:sura_names;src:url(${NAMES}) format("woff2");font-display:block}`}
      </style>
      {drawn ? (
        <>
          {/* Left to right, because the name's number and the word for surah are Latin letters to the browser. */}
          <span aria-hidden="true" dir="ltr" className="font-normal" style={{ fontFamily: "sura_names" }}>
            {String(surah.number).padStart(3, "0")}
            {full && "\u00a0surah"}
          </span>
          <span className="sr-only">{text}</span>
        </>
      ) : (
        <span className="font-bold" style={{ fontSize: "0.78em" }}>
          {text}
        </span>
      )}
    </span>
  );
}
