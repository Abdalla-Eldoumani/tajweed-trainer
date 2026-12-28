"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Pick, Sentence } from "@/components/ui/Sentence";
import { useMemorizationReviews } from "@/hooks/useMemorizationReviews";
import { shadeOf, standing, VIEWS, type Standing, type View } from "@/lib/by-heart";
import { useCount } from "@/lib/count";
import { useTranslation } from "@/lib/i18n";
import { versesForSurah } from "@/lib/memorization-scope";
import { pageForVerse, surahForPage, TOTAL_HIZB, TOTAL_JUZ, TOTAL_MUSHAF_PAGES, TOTAL_RUB, versesForHizb, versesForJuz, versesForPage, versesForRub } from "@/lib/navigation";
import { surahName, toArabicIndic } from "@/lib/utils";
import surahIndex from "@/data/content/surah-index.json";
import type { SurahHeader } from "@/lib/types";
import { MushafMap } from "./MushafMap";

const SURAHS = surahIndex as SurahHeader[];

/** What somebody knows, as a drawing of all the pages and as a list. */
export function WholeMushaf({ known }: { known: Set<string> }) {
  const { t, isAr, lang } = useTranslation();
  const count = useCount();
  const { reviews } = useMemorizationReviews();
  const [view, setView] = useState<View>("known");
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));

  const now = useMemo(() => new Date(), [reviews]); // eslint-disable-line react-hooks/exhaustive-deps -- a day can pass while the page is open
  const shade = useCallback((key: string) => shadeOf(view, key, known, reviews, now), [view, known, reviews, now]);

  const describe = (page: number) => {
    const { verses, known: own, due, slips, last } = standing(versesForPage(page), known, reviews, now);
    const surah = surahForPage(page);
    const says = [t("heart.page").replace("{page}", num(page)).replace("{surah}", surah ? surahName(surah, isAr) : "")];
    if (own === 0) says.push(t("heart.knowNone"));
    else if (view === "known") says.push(own === verses ? t("heart.knowAll") : t("heart.knowPart").replace("{n}", num(own)).replace("{verses}", count("verse", verses, true)));
    else if (view === "when") {
      says.push(last ? t("heart.lastOn").replace("{date}", dayName(last, lang)) : t("heart.never"));
      if (due > 0) says.push(t("heart.dueHere").replace("{verses}", count("verse", due, true)));
    } else says.push(slips > 0 ? t("heart.slipsHere").replace("{mistakes}", count("mistake", slips)) : t("heart.noSlipsHere"));
    return says.join(" ");
  };

  return (
    <section className="mt-14">
      <h2 className="text-h2 font-bold">{t("heart.map")}</h2>
      {known.size > 0 && (
        <p className="mt-3">
          <Sentence
            text={t("heart.show")}
            parts={{ what: <Pick label={t("heart.showLabel")} value={view} options={VIEWS.map((value) => ({ value, label: t(`heart.show.${value}`) }))} onChange={setView} /> }}
          />
        </p>
      )}
      <p className="mb-6 mt-2 max-w-read text-soft">{t(`heart.hint.${view}`)}</p>
      <MushafMap shade={shade} describe={describe} />
      {known.size > 0 && <Parts known={known} view={view} now={now} />}
    </section>
  );
}

const dayName = (day: string, lang: string) => new Date(`${day}T00:00:00`).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", { day: "numeric", month: "long" });

const SPLITS = {
  surah: { total: 114, versesOf: versesForSurah },
  juz: { total: TOTAL_JUZ, versesOf: versesForJuz },
  hizb: { total: TOTAL_HIZB, versesOf: versesForHizb },
  quarter: { total: TOTAL_RUB, versesOf: versesForRub },
  page: { total: TOTAL_MUSHAF_PAGES, versesOf: versesForPage },
} satisfies Record<string, { total: number; versesOf: (n: number) => string[] }>;
type Split = keyof typeof SPLITS;

/** The same in words, for each surah, juz, hizb, quarter or page. */
function Parts({ known, view, now }: { known: Set<string>; view: View; now: Date }) {
  const { t, isAr } = useTranslation();
  const count = useCount();
  const { reviews } = useMemorizationReviews();
  const [split, setSplit] = useState<Split>("surah");
  const [all, setAll] = useState(false);
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));

  const rows = useMemo(() => {
    const { total, versesOf } = SPLITS[split];
    return Array.from({ length: total }, (_, i) => ({ n: i + 1, first: versesOf(i + 1)[0], own: standing(versesOf(i + 1), known, reviews, now) }));
  }, [split, known, reviews, now]);

  const matters = ({ known: own, due, slips }: Standing) => (view === "known" ? own : view === "when" ? due : slips);
  const some = rows.filter(({ own }) => own.known > 0);
  // What's due and what goes wrong is worth reading from the top. What's known is in the order of the book.
  const shown = all ? rows : view === "known" ? some : some.filter(({ own }) => matters(own) > 0).sort((a, b) => matters(b.own) - matters(a.own));

  const nameOf = (n: number) => {
    if (split === "surah") return surahName(SURAHS[n - 1], isAr);
    if (split === "quarter") return t("heart.quarter").replace("{n}", num(Math.ceil(n / 4))).replace("{quarter}", num(((n - 1) % 4) + 1));
    return t(split === "page" ? "heart.onlyPage" : `heart.${split}`).replace("{n}", num(n));
  };
  const says = ({ verses, known: own, due, slips }: Standing) => {
    if (view === "when") return due > 0 ? t("heart.due").replace("{verses}", count("verse", due, true)) : t("heart.notDue");
    if (view === "slips") return slips > 0 ? count("mistake", slips) : t("heart.noSlipsHere");
    return own === verses ? t("heart.allOf").replace("{verses}", count("verse", verses)) : t("heart.partOf").replace("{n}", num(own)).replace("{verses}", count("verse", verses, true));
  };

  return (
    <div className="mt-10">
      <p>
        <Sentence
          text={t("heart.list")}
          parts={{
            part: (
              <Pick
                label={t("heart.listLabel")}
                value={split}
                options={(Object.keys(SPLITS) as Split[]).map((value) => ({ value, label: t(`heart.by.${value}`) }))}
                onChange={(value) => {
                  setSplit(value);
                  setAll(false);
                }}
              />
            ),
          }}
        />
      </p>
      <ul className="mt-3 gap-x-14 border-b border-line md:columns-2 xl:columns-3">
        {shown.map(({ n, first, own }) => {
          const [surah, ayah] = first.split(":").map(Number);
          return (
            <li key={n} className="break-inside-avoid border-t border-line">
              <Link href={`/mushaf/page/${pageForVerse(surah, ayah)}?v=${first}`} className="group flex min-h-tap flex-wrap items-baseline justify-between gap-x-6 py-2">
                <span className="font-bold underline-offset-4 group-hover:underline">{nameOf(n)}</span>
                <span className={own.known > 0 ? undefined : "text-soft"}>{says(own)}</span>
              </Link>
            </li>
          );
        })}
        {shown.length === 0 && <li className="border-t border-line py-2">{t(view === "slips" ? "heart.noSlipsHere" : "heart.nothingDue")}</li>}
      </ul>
      {!all && shown.length < rows.length && (
        <Button variant="ghost" className="mt-2" onClick={() => setAll(true)}>
          {t("heart.others")}
        </Button>
      )}
    </div>
  );
}
