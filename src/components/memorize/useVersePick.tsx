"use client";

import { useMemo, useState, type ReactNode } from "react";
import { inOrder } from "@/components/mushaf/MushafIndex";
import { Pick } from "@/components/ui/Sentence";
import { useMemorization } from "@/hooks/useMemorization";
import { useTranslation } from "@/lib/i18n";
import { surahName, toArabicIndic } from "@/lib/utils";
import surahIndex from "@/data/content/surah-index.json";
import type { SurahHeader } from "@/lib/types";

const SURAHS = surahIndex as SurahHeader[];

/** One of the verses somebody knows, chosen inside a sentence. */
export function useVersePick(): { verseKey: string | null; parts: Record<"verse" | "surah", ReactNode> } {
  const { t, isAr } = useTranslation();
  const { memorized } = useMemorization();
  const [chosen, setChosen] = useState<string | null>(null);

  const bySurah = useMemo(() => {
    const own = new Map<number, number[]>();
    for (const key of inOrder([...memorized])) {
      const [surah, ayah] = key.split(":").map(Number);
      own.set(surah, [...(own.get(surah) ?? []), ayah]);
    }
    return own;
  }, [memorized]);

  // One that isn't known any more gives way to the first that is.
  const first = [...bySurah][0];
  const verseKey = chosen && memorized.has(chosen) ? chosen : first ? `${first[0]}:${first[1][0]}` : null;
  const [surah, ayah] = (verseKey ?? "1:1").split(":").map(Number);
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));

  return {
    verseKey,
    parts: {
      surah: (
        <Pick
          label={t("heart.surah")}
          value={surah}
          options={[...bySurah.keys()].map((value) => ({ value, label: surahName(SURAHS[value - 1], isAr) }))}
          onChange={(value) => setChosen(`${value}:${bySurah.get(value)![0]}`)}
        />
      ),
      verse: (
        <Pick label={t("heart.verse")} value={ayah} options={(bySurah.get(surah) ?? []).map((value) => ({ value, label: num(value) }))} onChange={(value) => setChosen(`${surah}:${value}`)} />
      ),
    },
  };
}
