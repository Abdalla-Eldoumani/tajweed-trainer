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

/** A verse chosen inside a sentence: one that somebody knows, or any at all. */
export function useVersePick(any = false): { verseKey: string | null; parts: Record<"verse" | "surah", ReactNode> } {
  const { t, isAr } = useTranslation();
  const { memorized } = useMemorization();
  const [chosen, setChosen] = useState<string | null>(null);

  const bySurah = useMemo(() => {
    if (any) return new Map(SURAHS.map(({ number, versesCount }) => [number, Array.from({ length: versesCount }, (_, i) => i + 1)]));
    const own = new Map<number, number[]>();
    for (const key of inOrder([...memorized])) {
      const [surah, ayah] = key.split(":").map(Number);
      own.set(surah, [...(own.get(surah) ?? []), ayah]);
    }
    return own;
  }, [any, memorized]);

  // One that isn't known any more gives way to the first that is.
  const verseKey = chosen && (any || memorized.has(chosen)) ? chosen : (inOrder([...memorized])[0] ?? (any ? "1:1" : null));
  const [surah, ayah] = (verseKey ?? "1:1").split(":").map(Number);
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const open = (to: number) => {
    const verses = bySurah.get(to)!;
    // Out of all of them, the next one to learn.
    setChosen(`${to}:${(any && verses.find((own) => !memorized.has(`${to}:${own}`))) || verses[0]}`);
  };

  return {
    verseKey,
    parts: {
      surah: (
        <Pick
          label={t("heart.surah")}
          value={surah}
          options={[...bySurah.keys()].map((value) => ({ value, label: surahName(SURAHS[value - 1], isAr) }))}
          onChange={open}
        />
      ),
      verse: (
        <Pick label={t("heart.verse")} value={ayah} options={(bySurah.get(surah) ?? []).map((value) => ({ value, label: num(value) }))} onChange={(value) => setChosen(`${surah}:${value}`)} />
      ),
    },
  };
}
