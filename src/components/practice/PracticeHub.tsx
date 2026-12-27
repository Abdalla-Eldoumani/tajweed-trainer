"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LESSONS } from "@/components/home/LessonList";
import { ButtonLink } from "@/components/ui/Button";
import { useMemorization } from "@/hooks/useMemorization";
import { useProgress } from "@/hooks/useProgress";
import { useReviews } from "@/hooks/useReviews";
import { useCount } from "@/lib/count";
import { useTranslation } from "@/lib/i18n";
import { daysInARow } from "@/lib/streak";
import { curly, toArabicIndic } from "@/lib/utils";

interface PracticeHubProps {
  /** How many questions each lesson has. */
  counts: Record<string, number>;
  total: number;
}

export function PracticeHub({ counts, total }: PracticeHubProps) {
  const { t, isAr } = useTranslation();
  const count = useCount();
  const { progress } = useProgress();
  const { due } = useReviews().stats();
  const { count: known, mounted } = useMemorization();

  // The page is built ahead, in some other week, so the days wait for the browser's date.
  const [days, setDays] = useState(0);
  const { currentStreak, longestStreak, lastPracticeDate } = progress.streaks;
  useEffect(() => setDays(daysInARow(currentStreak, lastPracticeDate)), [currentStreak, lastPracticeDate]);

  const row = (of: string, title: string, questions: number) => {
    const score = progress.modules[of]?.quizScores.at(-1)?.score;
    return (
      <li key={of} className="border-t border-line">
        <Link href={`/practice/${of}`} className="group flex flex-wrap items-baseline justify-between gap-x-8 py-3">
          <h2 className="text-h3 font-bold underline-offset-[0.2em] group-hover:underline">{title}</h2>
          <span className="text-soft">
            {count("question", questions)}
            {score !== undefined && `${isAr ? "، " : ", "}${t("lesson.lastQuiz").replace("{n}", isAr ? toArabicIndic(score) : String(score))}`}
          </span>
        </Link>
      </li>
    );
  };

  return (
    <div className="pb-10 pt-8 sm:pt-10">
      <h1 className="text-h1 font-bold">{t("practice.title")}</h1>
      <p className="mt-3 max-w-read">
        {t("practice.intro")} <span className="max-sm:hidden">{t("practice.keys")}</span>
      </p>
      {days > 0 && (
        <p className="mt-2">
          {t("practice.days").replace("{days}", count("day", days, true))}
          {longestStreak > days && ` ${t("practice.longest").replace("{days}", count("day", longestStreak))}`}
        </p>
      )}
      {due > 0 && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-x-10 gap-y-3 border-y border-ink py-4">
          <p className="max-w-read">{t("practice.due").replace("{questions}", count("question", due))}</p>
          <ButtonLink href="/practice/review">{t("practice.goOver")}</ButtonLink>
        </div>
      )}
      <ul className="mt-8 border-b border-line">
        {row("mixed", t("practice.mixed"), total)}
        {LESSONS.map(({ id, title_en, title_ar }) => row(id, curly(isAr ? title_ar : title_en), counts[id]))}
      </ul>
      {mounted && (
        <p className="mt-8">
          {known > 0 ? t("practice.byHeart").replace("{verses}", count("verse", known, true)) : t("practice.byHeartNone")}{" "}
          <Link href="/memorize" className="link">
            {t(known > 0 ? "practice.revise" : "practice.startByHeart")}
          </Link>
        </p>
      )}
    </div>
  );
}
