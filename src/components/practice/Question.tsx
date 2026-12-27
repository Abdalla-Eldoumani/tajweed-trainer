"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PlayWords } from "@/components/quran/PlayWords";
import { Button } from "@/components/ui/Button";
import { Prose, quotesQuran } from "@/components/ui/Prose";
import { useSmall } from "@/hooks/useSmall";
import { useSpeech } from "@/hooks/useSpeech";
import { useTranslation } from "@/lib/i18n";
import { answeredWords } from "@/lib/lesson-notes";
import { pageForVerse } from "@/lib/navigation";
import { prefersReducedMotion } from "@/lib/reduced-motion";
import type { PracticeQuestion } from "@/lib/types";
import { cn, curly, formatSurahReference, toArabicIndic } from "@/lib/utils";
import { Words } from "./Words";

interface QuestionProps {
  question: PracticeQuestion;
  onAnswer: (right: boolean) => void;
  onNext: () => void;
  nextLabel: string;
}

/** One question: the words large, four answers under the keys 1 to 4, and then the words again with their notes. */
export function Question({ question, onAnswer, onNext, nextLabel }: QuestionProps) {
  const { t, lang, isAr } = useTranslation();
  const small = useSmall();
  const speech = useSpeech();
  const [chosen, setChosen] = useState<number | null>(null);
  const result = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);

  const answers = (isAr && question.optionsAr) || question.options;
  // The two lists are in the same order, and every question has one right answer.
  const right = question.options.indexOf(question.correctAnswer);
  const prompt = (isAr && question.prompt.ar) || question.prompt.en;
  const explanation = (isAr && question.explanation.ar) || question.explanation.en;
  const answered = chosen !== null;

  const choose = (i: number) => {
    if (answered) return;
    setChosen(i);
    onAnswer(i === right);
  };

  const keyed = useRef(choose);
  useEffect(() => {
    keyed.current = choose;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector("dialog[open]")) return;
      if (/^[1-4]$/.test(event.key)) keyed.current(Number(event.key) - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Enter goes on from here. On a phone the explanation comes up from under the fold.
  useEffect(() => {
    if (!answered) return;
    next.current?.focus({ preventScroll: true });
    result.current?.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [answered]);

  return (
    <>
      <div className="my-4 sm:my-8">
        <Words question={question} answered={answered} min={small ? 34 : 44} max={small ? 84 : 128} noteSize={small ? 18 : 21} />
      </div>
      <Source question={question} className="justify-center" />

      <div className="mt-6 gap-x-16 sm:mt-10 lg:grid lg:grid-cols-2 lg:grid-rows-[auto_1fr]">
        <h2 id="practice-prompt" className={cn("text-h3 font-bold", quotesQuran(prompt) && "leading-[1.5]")}>
          <Prose>{prompt}</Prose>
        </h2>

        <ol aria-labelledby="practice-prompt" className="mt-3 self-start border-b border-line lg:row-span-2 lg:mt-0">
          {answers.map((answer, i) => {
            const says = !answered ? null : i === right ? "right" : i === chosen ? "wrong" : null;
            return (
              <li key={answer} className="border-t border-line">
                <button
                  type="button"
                  aria-keyshortcuts={String(i + 1)}
                  aria-disabled={answered}
                  onClick={() => choose(i)}
                  className={cn(
                    "flex w-full items-baseline gap-4 py-2.5 text-start sm:py-3",
                    !answered && "hover:bg-wash",
                    answered && !says && "cursor-default text-soft",
                    says && "cursor-default",
                    says === "right" && "font-bold",
                  )}
                >
                  <span className="w-5 shrink-0 text-center tabular-nums" aria-hidden="true">
                    {isAr ? toArabicIndic(i + 1) : i + 1}
                  </span>
                  <span className={cn("min-w-0 flex-1", quotesQuran(answer) && "leading-[1.7]")}>
                    <Prose>{answer}</Prose>
                  </span>
                  {says && (
                    <span className="flex shrink-0 items-baseline gap-2">
                      <Mark right={says === "right"} />
                      {t(says === "wrong" ? "practice.yours" : chosen === right ? "practice.right" : "practice.theAnswer")}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>

        {!answered && speech.supported && (
          <Button variant="ghost" className="mt-2 self-start justify-self-start" aria-pressed={speech.speaking} onClick={() => (speech.speaking ? speech.cancel() : speech.speak(prompt, lang))}>
            {t(speech.speaking ? "speech.stop" : "speech.read")}
          </Button>
        )}
        {answered && (
          <div ref={result} aria-live="polite" className="mt-6 max-md:scroll-mb-24 lg:mt-4">
            <p className="font-bold">{t(chosen === right ? "practice.isRight" : "practice.isWrong")}</p>
            <p className={cn("mt-1 max-w-read", quotesQuran(explanation) && "leading-[1.7]")}>
              <Prose>{explanation}</Prose>
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-2">
              <Button ref={next} size="lg" onClick={onNext}>
                {nextLabel}
              </Button>
              <Link className="link inline-flex min-h-tap items-center" href={`/learn/${question.moduleId}#${question.explanation.lessonAnchor}`}>
                {t("practice.inTheLesson")}
              </Link>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/** Where the words are, and how they sound. */
export function Source({ question, className }: { question: PracticeQuestion; className?: string }) {
  const { t, lang, isAr } = useTranslation();
  const { surah, ayah, arabic, surah_name_en: en, surah_name_ar: ar } = question.example;
  const own = answeredWords(question.moduleId, `${surah}:${ayah}`, arabic, question.explanation.lessonAnchor);
  return (
    <p className={cn("flex flex-wrap items-center gap-x-6", className)}>
      {own && <PlayWords surah={surah} ayah={ayah} surahName={isAr ? ar : en} first={own.first} last={own.last} words={own.total} label={t("lesson.hearIt")} />}
      <Link href={`/mushaf/page/${pageForVerse(surah, ayah)}?v=${surah}:${ayah}`} className="link">
        {curly(formatSurahReference({ en, ar }, surah, ayah, lang))}
      </Link>
    </p>
  );
}

const Mark = ({ right }: { right: boolean }) => (
  <svg width="0.85em" height="0.85em" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
    <path d={right ? "M2 8.5 6 13 14 3" : "M3 3 13 13M13 3 3 13"} />
  </svg>
);
