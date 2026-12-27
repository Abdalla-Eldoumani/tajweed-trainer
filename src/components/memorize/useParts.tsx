"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Pick } from "@/components/ui/Sentence";
import { useTranslation } from "@/lib/i18n";
import { versesForJuz, versesForRange, versesForSurah } from "@/lib/memorization-scope";
import { ayahCountForSurah, TOTAL_JUZ } from "@/lib/navigation";
import { surahName, toArabicIndic } from "@/lib/utils";
import surahIndex from "@/data/content/surah-index.json";
import type { SurahHeader } from "@/lib/types";

const SURAHS = surahIndex as SurahHeader[];
const SCOPES = ["surah", "juz", "verses"] as const;
export type Scope = (typeof SCOPES)[number];

interface Parts {
  scope: Scope;
  /** Every verse of what's chosen. */
  verses: string[];
  /** The choices, for a sentence: {scope}, {surah}, {juz}, {from} and {to}. */
  parts: Record<string, ReactNode>;
  /** What's chosen, in words. */
  name: string;
}

const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** A part of the Qur'an, chosen inside a sentence: a surah, a juz, or some verses of a surah. */
export function useParts(firstSurah = 1): Parts {
  const { t, isAr } = useTranslation();
  const [scope, setScope] = useState<Scope>("surah");
  const [chosen, setSurah] = useState<number | null>(null);
  const [juz, setJuz] = useState(30);
  const [range, setRange] = useState<[number, number]>([1, 5]);
  const surah = chosen ?? firstSurah;
  const last = ayahCountForSurah(surah);
  const from = Math.min(range[0], last);
  const to = Math.min(range[1], last);

  const verses = useMemo(
    () => (scope === "surah" ? versesForSurah(surah) : scope === "juz" ? versesForJuz(juz) : versesForRange(surah, from, to)),
    [scope, surah, juz, from, to],
  );

  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const numbers = (list: number[]) => list.map((value) => ({ value, label: num(value) }));
  const parts = {
    scope: <Pick label={t("heart.scope")} value={scope} options={SCOPES.map((value) => ({ value, label: t(`heart.scope.${value}`) }))} onChange={setScope} />,
    surah: <Pick label={t("heart.surah")} value={surah} options={SURAHS.map((s) => ({ value: s.number, label: `${num(s.number)}. ${surahName(s, isAr)}` }))} onChange={setSurah} />,
    juz: <Pick label={t("heart.juzLabel")} value={juz} options={numbers(upTo(TOTAL_JUZ))} onChange={setJuz} />,
    // The end never comes before the beginning.
    from: <Pick label={t("heart.from")} value={from} options={numbers(upTo(last))} onChange={(value) => setRange([value, Math.max(value, to)])} />,
    to: <Pick label={t("heart.to")} value={to} options={numbers(upTo(last))} onChange={(value) => setRange([Math.min(value, from), value])} />,
  };

  const own = surahName(SURAHS[surah - 1], isAr);
  const name = scope === "surah" ? own : scope === "juz" ? t("heart.juz").replace("{n}", num(juz)) : `${own} ${num(surah)}:${num(from)}${isAr ? "\u2013" : "-"}${num(to)}`;
  return { scope, verses, parts, name };
}
