"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Prose, quotesQuran } from "@/components/ui/Prose";
import { useAnalytics } from "@/hooks/useAnalytics";
import { useProgress } from "@/hooks/useProgress";
import { useReviews } from "@/hooks/useReviews";
import { useSmall } from "@/hooks/useSmall";
import { useCount } from "@/lib/count";
import { useTranslation } from "@/lib/i18n";
import { getDueQuestions, getRandomQuestions } from "@/lib/question-pool";
import { getDueQuestionIds } from "@/lib/spaced-repetition";
import { getProgress } from "@/lib/storage";
import type { PracticeQuestion } from "@/lib/types";
import { cn, toArabicIndic } from "@/lib/utils";
import { Question, Source } from "./Question";
import { Words } from "./Words";

const TEN = 10;

interface QuizProps {
  /** A lesson's id, or "mixed" for all of them, or "review" for the ones that are due. */
  of: string;
  title: string;
}

/** Ten questions, one on the screen at a time, and at the end the words that were missed. */
export function Quiz({ of, title }: QuizProps) {
  const { t, isAr } = useTranslation();
  const { saveQuizScore, updateStreak } = useProgress();
  const { recordReview } = useReviews();
  const { record } = useAnalytics();
  const [round, setRound] = useState(0);
  const [questions, setQuestions] = useState(() => pick(of));
  const [at, setAt] = useState(0);
  const [missed, setMissed] = useState<PracticeQuestion[]>([]);
  const top = useRef<HTMLHeadingElement>(null);
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));

  useEffect(() => {
    if (questions.length > 0) record(of === "review" ? "review.start" : "quiz.start", of);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each round
  }, [round]);

  const question = questions[at];
  const answer = (right: boolean) => {
    recordReview(question.questionId, right);
    if (!right) setMissed((before) => [...before, question]);
  };
  const next = () => {
    setAt(at + 1);
    window.scrollTo(0, 0);
    // The button that had the focus goes away.
    top.current?.focus({ preventScroll: true });
    if (at + 1 < questions.length) return;
    const percent = Math.round(((questions.length - missed.length) / questions.length) * 100);
    saveQuizScore(of, of === "review" ? "review" : "quiz", percent);
    updateStreak();
    record("quiz.finish", `${of}:${percent}`);
  };
  const again = () => {
    setQuestions(pick(of));
    setAt(0);
    setMissed([]);
    setRound(round + 1);
    window.scrollTo(0, 0);
  };

  return (
    <div className="pb-10 pt-6 sm:pt-8">
      <div className="flex items-baseline justify-between gap-6">
        <h1 ref={top} tabIndex={-1} className="text-h3 font-bold">
          {title}
        </h1>
        {question && <p className="shrink-0">{t("practice.questionOf").replace("{current}", num(at + 1)).replace("{total}", num(questions.length))}</p>}
      </div>
      {question ? (
        <Question
          key={`${round} ${at}`}
          question={question}
          onAnswer={answer}
          onNext={next}
          nextLabel={t(at + 1 < questions.length ? "practice.next" : "practice.finish")}
        />
      ) : questions.length > 0 ? (
        <End total={questions.length} missed={missed} onAgain={again} more={pick(of).length > 0} review={of === "review"} />
      ) : (
        <div className="mt-4">
          <p className="max-w-read">{t("review.empty")}</p>
          <ButtonLink href="/practice/mixed" className="mt-6">
            {t("practice.mixed")}
          </ButtonLink>
        </div>
      )}
    </div>
  );
}

function pick(of: string): PracticeQuestion[] {
  if (of === "review") return getDueQuestions(getDueQuestionIds(getProgress().reviews), TEN);
  return getRandomQuestions(TEN, of === "mixed" ? undefined : of);
}

interface EndProps {
  total: number;
  missed: PracticeQuestion[];
  onAgain: () => void;
  /** Whether there's another round to ask. */
  more: boolean;
  review: boolean;
}

function End({ total, missed, onAgain, more, review }: EndProps) {
  const { t, isAr } = useTranslation();
  const count = useCount();
  const small = useSmall();
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));

  return (
    <div className="mt-6" role="status">
      <p className="text-h2 font-bold">
        {missed.length === 0
          ? t("practice.allRight").replace("{questions}", count("question", total, true))
          : t("practice.score").replace("{n}", num(total - missed.length)).replace("{total}", num(total))}
      </p>
      <div className="mt-6 flex flex-wrap gap-4">
        {more && (
          <Button size="lg" onClick={onAgain}>
            {t(review ? "practice.moreDue" : "practice.again")}
          </Button>
        )}
        <ButtonLink href="/practice" variant="outline" size="lg">
          {t("practice.others")}
        </ButtonLink>
      </div>
      {missed.length > 0 && (
        <section className="mt-14">
          <h2 className="text-h2 font-bold">{t("practice.missed")}</h2>
          <p className="mt-2 text-soft">{t("practice.missedHint")}</p>
          <ul className="mt-6">
            {missed.map((question) => {
              const prompt = (isAr && question.prompt.ar) || question.prompt.en;
              const answer = (isAr && question.correctAnswerAr) || question.correctAnswer;
              return (
                <li key={question.questionId} className="grid items-center gap-x-12 gap-y-2 border-t border-line py-6 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
                  <Words question={question} answered min={small ? 32 : 36} max={small ? 58 : 84} noteSize={small ? 17 : 19} />
                  <div>
                    <p className={cn(quotesQuran(prompt) && "leading-[1.7]")}>
                      <Prose>{prompt}</Prose>
                    </p>
                    <p className={cn("mt-1 font-bold", quotesQuran(answer) && "leading-[1.7]")}>
                      <Prose>{answer}</Prose>
                    </p>
                    <Source question={question} className="mt-1" />
                    <Link className="link" href={`/learn/${question.moduleId}#${question.explanation.lessonAnchor}`}>
                      {t("practice.inTheLesson")}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
