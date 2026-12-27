"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useMemorization } from "@/hooks/useMemorization";
import { useMemorizationReviews } from "@/hooks/useMemorizationReviews";
import { useProgress } from "@/hooks/useProgress";
import { useTranslation } from "@/lib/i18n";
import { getLastRead } from "@/lib/storage";
import { toArabicIndic } from "@/lib/utils";
import type { VerseLocation } from "@/lib/types";
import { LESSONS } from "./LessonList";

/** What somebody left open last time: a page, a lesson, verses to revise, a run of days. Nothing for a new visitor. */
export function WhereYouAre() {
  const { t, isAr } = useTranslation();
  const { progress, moduleProgress } = useProgress();
  const { memorized, count, mounted } = useMemorization();
  const { composeToday } = useMemorizationReviews();
  const [last, setLast] = useState<VerseLocation | null>(null);
  useEffect(() => setLast(getLastRead()), []);

  // Counts what today's session will really hold, so it never sends anybody to an empty one.
  const due = useMemo(() => {
    const today = composeToday(memorized);
    return mounted && count > 0 && today.order.length > 0 ? today.dueTotal : 0;
  }, [composeToday, memorized, mounted, count]);

  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const done = LESSONS.filter((lesson) => moduleProgress(lesson.id).lessonsCompleted.length > 0).length;
  const next = LESSONS.find((lesson) => moduleProgress(lesson.id).lessonsCompleted.length === 0);
  const days = progress.streaks.currentStreak;

  const lines = [
    last && { text: t("home.stoppedAt").replace("{n}", num(last.page)), href: `/mushaf/page/${last.page}`, link: t("home.carryOn") },
    done > 0 && {
      text: t("home.lessonsDone").replace("{n}", num(done)).replace("{total}", num(LESSONS.length)),
      href: next ? `/learn/${next.id}` : "/learn",
      link: next ? (isAr ? next.title_ar : next.title_en) : t("nav.allModules"),
    },
    due > 0 && { text: t("murajaah.homeDue").replace("{n}", num(due)), href: "/progress", link: t("murajaah.review") },
    days > 0 && { text: t(days === 1 ? "home.oneDay" : "home.daysInARow").replace("{n}", num(days)), href: "/practice", link: t("home.practiseToday") },
  ].filter((line) => !!line);

  if (lines.length === 0) return null;
  return (
    <section className="mt-20">
      <h2 className="mb-5 text-h2 font-bold">{t("home.whereYouAre")}</h2>
      <ul>
        {lines.map(({ text, href, link }) => (
          <li key={href} className="flex flex-wrap items-center justify-between gap-x-8 border-t border-line py-2">
            <span>{text}</span>
            <Link href={href} className="link inline-flex min-h-tap items-center">
              {link}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
