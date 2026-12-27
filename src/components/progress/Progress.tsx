"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { LESSONS } from "@/components/home/LessonList";
import { StoppedListening } from "@/components/mushaf/StoppedListening";
import { Button } from "@/components/ui/Button";
import { Sentence } from "@/components/ui/Sentence";
import { useAnalytics } from "@/hooks/useAnalytics";
import { useMemorization } from "@/hooks/useMemorization";
import { useMemorizationReviews } from "@/hooks/useMemorizationReviews";
import { useProgress } from "@/hooks/useProgress";
import { useCount } from "@/lib/count";
import { useTranslation } from "@/lib/i18n";
import { getModuleMastery } from "@/lib/mastery";
import { surahForPage } from "@/lib/navigation";
import { daysInARow } from "@/lib/streak";
import { cn, curly, surahName, toArabicIndic } from "@/lib/utils";
import { getMissedByModule } from "@/lib/weak-rules";
import { Khatmah } from "./Khatmah";

const IDS = LESSONS.map(({ id }) => id);
/** So many lessons to practise first, and so many quizzes to look back on. */
const WORST = 3;
const LAST = 10;

/** Where somebody is with everything, in words. */
export function Progress() {
  const { t, isAr } = useTranslation();
  const { progress } = useProgress();
  const count = useCount();
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));

  // Comes after the page, because it brings every question with it.
  const [lessonOf, setLessonOf] = useState<Record<string, string> | null>(null);
  const [days, setDays] = useState(0);
  const { currentStreak, longestStreak, lastPracticeDate } = progress.streaks;
  useEffect(() => {
    import("@/lib/question-pool").then((pool) => setLessonOf(pool.getQuestionModuleMap()));
  }, []);
  useEffect(() => setDays(daysInARow(currentStreak, lastPracticeDate)), [currentStreak, lastPracticeDate]);

  const today = new Date().toLocaleDateString("en-CA");
  const lessons = useMemo(() => (lessonOf ? getModuleMastery(progress, lessonOf, IDS, today) : null), [progress, lessonOf, today]);
  const worst = useMemo(() => (lessonOf ? getMissedByModule(progress, lessonOf, IDS, today).filter(({ missed }) => missed > 0).slice(0, WORST) : []), [progress, lessonOf, today]);
  const finished = IDS.filter((id) => (progress.modules[id]?.lessonsCompleted.length ?? 0) > 0).length;
  const nameOf = (id: string) => {
    const lesson = LESSONS.find((own) => own.id === id);
    return lesson ? curly(isAr ? lesson.title_ar : lesson.title_en) : t(id === "review" ? "review.title" : "practice.mixed");
  };
  const comma = isAr ? "، " : ", ";
  const started = finished > 0 || days > 0 || Object.keys(progress.modules).length > 0;

  return (
    <div className={cn("pb-10 pt-8 sm:pt-10", !lessons && "invisible")}>
      <h1 className="text-h1 font-bold">{t("progress.title")}</h1>
      <p className="mt-3 max-w-read">
        {started ? (
          <>
            {finished === LESSONS.length ? t("progress.finishedAll") : t("progress.finished").replace("{n}", num(finished))}
            {days > 0 && ` ${t("practice.days").replace("{days}", count("day", days, true))}`}
            {days > 0 && longestStreak > days && ` ${t("practice.longest").replace("{days}", count("day", longestStreak))}`}
          </>
        ) : (
          t("progress.none")
        )}{" "}
        {t("progress.kept")}{" "}
        <Link href="/settings#backup" className="link">
          {t("progress.copy")}
        </Link>
      </p>

      <div className="mt-12 gap-x-16 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)]">
        <section>
          <h2 className="text-h2 font-bold">{t("progress.lessons")}</h2>
          {worst.length > 0 && (
            <p className="mt-2">
              <Sentence
                text={t("progress.weak")}
                parts={{
                  lessons: worst.map(({ moduleId, missed }, i) => (
                    <Fragment key={moduleId}>
                      {i > 0 && comma}
                      <Link href={`/practice/${moduleId}`} className="link">
                        {nameOf(moduleId)}
                      </Link>{" "}
                      ({count("time", missed)})
                    </Fragment>
                  )),
                }}
              />
            </p>
          )}
          <ul className="mt-4 border-b border-line">
            {(lessons ?? []).map(({ moduleId, latestScore, bestScore, mastered, due }) => {
              const done = (progress.modules[moduleId]?.lessonsCompleted.length ?? 0) > 0;
              const facts = [
                latestScore !== null && t("progress.lastQuiz").replace("{n}", num(latestScore)),
                bestScore !== null && bestScore !== latestScore && t("progress.best").replace("{n}", num(bestScore)),
                mastered > 0 && t("progress.wellKnown").replace("{n}", count("question", mastered)),
                due > 0 && t("progress.toGoOver").replace("{n}", count("question", due)),
              ].filter((fact) => fact !== false);
              return (
                <li key={moduleId} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-6 border-t border-line py-2">
                  <h3 className="font-bold">
                    <Link href={`/learn/${moduleId}`} className="inline-flex min-h-9 items-center underline-offset-4 hover:underline">
                      {nameOf(moduleId)}
                    </Link>
                  </h3>
                  <Link href={`/practice/${moduleId}`} className="link inline-flex min-h-9 items-center" aria-label={`${t("progress.practise")}: ${nameOf(moduleId)}`}>
                    {t("progress.practise")}
                  </Link>
                  <p className="col-span-2 -mt-0.5 pb-1 text-soft">
                    {[t(done ? "progress.done" : facts.length > 0 ? "progress.begun" : "progress.notYet"), ...facts].join(comma)}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="space-y-12 max-lg:mt-12">
          <Reading />
          <ByHeart />
          <Quizzes nameOf={nameOf} />
        </div>
      </div>

      <StartOver />
    </div>
  );
}

function Reading() {
  const { t, isAr } = useTranslation();
  const { progress } = useProgress();
  const page = progress.lastRead?.page;
  const surah = page ? surahForPage(page) : null;
  return (
    <section>
      <h2 className="text-h2 font-bold">{t("progress.reading")}</h2>
      <p className="mt-2">
        {page
          ? t("progress.wereOn")
              .replace("{page}", isAr ? toArabicIndic(page) : String(page))
              .replace("{surah}", surah ? surahName(surah, isAr) : "")
          : t("progress.notRead")}{" "}
        <Link href={page ? `/mushaf/page/${page}` : "/mushaf"} className="link">
          {t(page ? "home.carryOn" : "progress.openIt")}
        </Link>
      </p>
      <StoppedListening />
      <Khatmah />
    </section>
  );
}

function ByHeart() {
  const { t, isAr } = useTranslation();
  const count = useCount();
  const { memorized, count: known } = useMemorization();
  const { composeToday } = useMemorizationReviews();
  const due = useMemo(() => composeToday(memorized).order.length, [composeToday, memorized]);
  return (
    <section>
      <h2 className="text-h2 font-bold">{t("heart.title")}</h2>
      <p className="mt-2">
        {known > 0
          ? t("progress.heart")
              .replace("{verses}", count("verse", known, true))
              .replace("{due}", due > 0 ? t("progress.heartDue").replace("{n}", isAr ? count("verse", due) : String(due)) : "")
          : t("practice.byHeartNone")}{" "}
        <Link href="/memorize" className="link">
          {t("progress.seeThem")}
        </Link>
      </p>
    </section>
  );
}

function Quizzes({ nameOf }: { nameOf: (id: string) => string }) {
  const { t, isAr } = useTranslation();
  const { progress } = useProgress();
  const { events } = useAnalytics();
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const last = Object.entries(progress.modules)
    .flatMap(([id, { quizScores }]) => quizScores.map((quiz) => ({ ...quiz, id })))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, LAST);
  if (last.length === 0) return null;
  const starts = events.filter(({ type }) => type === "quiz.start" || type === "review.start").length;
  const ends = events.filter(({ type }) => type === "quiz.finish").length;

  return (
    <section>
      <h2 className="text-h2 font-bold">{t("progress.quizzes")}</h2>
      {starts >= ends && ends > 0 && <p className="mt-2">{t("progress.quizCount").replace("{n}", num(starts)).replace("{m}", num(ends))}</p>}
      <ul className="mt-4 border-b border-line">
        {last.map(({ id, score, date }, i) => (
          <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-6 border-t border-line py-2">
            <span>{nameOf(id)}</span>
            <span className="text-soft">
              {num(score)}
              {isAr ? "٪، " : "%, "}
              {new Date(date).toLocaleDateString(isAr ? "ar-EG" : "en-GB", { day: "numeric", month: "long" })}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function StartOver() {
  const { t } = useTranslation();
  const { resetProgress } = useProgress();
  const [asking, setAsking] = useState(false);
  return (
    <section className="mt-16">
      <h2 className="text-h2 font-bold">{t("progress.over")}</h2>
      <p className="mt-2 max-w-read">{t("progress.overText")}</p>
      {asking ? (
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2" role="alert">
          <p>{t("progress.sure")}</p>
          <Button
            onClick={() => {
              resetProgress();
              setAsking(false);
            }}
          >
            {t("progress.yesDelete")}
          </Button>
          <Button variant="outline" onClick={() => setAsking(false)}>
            {t("progress.keepIt")}
          </Button>
        </div>
      ) : (
        <Button variant="outline" className="mt-4" onClick={() => setAsking(true)}>
          {t("progress.deleteAll")}
        </Button>
      )}
    </section>
  );
}
