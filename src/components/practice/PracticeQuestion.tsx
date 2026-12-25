"use client";

import { useState } from "react";
import Link from "next/link";
import { ArabicText } from "@/components/ui/ArabicText";
import { AudioPlayer } from "@/components/ui/AudioPlayer";
import { QuranFrame } from "@/components/ui/QuranFrame";
import { cn, formatSurahReference, toArabicIndic } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";
import { useSpeech } from "@/hooks/useSpeech";
import type { PracticeQuestion as PracticeQuestionType } from "@/lib/types";

interface PracticeQuestionProps {
  question: PracticeQuestionType;
  questionNumber: number;
  totalQuestions: number;
  onAnswer: (correct: boolean) => void;
}

export function PracticeQuestion({ question, questionNumber, totalQuestions, onAnswer }: PracticeQuestionProps) {
  const { t, lang, isAr } = useTranslation();
  const { supported: speechSupported, speaking, speak, cancel } = useSpeech();
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [answered, setAnswered] = useState(false);

  const displayOptions = isAr && question.optionsAr ? question.optionsAr : question.options;
  const displayCorrect = isAr && question.correctAnswerAr ? question.correctAnswerAr : question.correctAnswer;
  const promptText = (isAr && question.prompt.ar) || question.prompt.en;
  const explanationText = (isAr && question.explanation.ar) || question.explanation.en;
  const lessonHref = `/learn/${question.moduleId}#${question.explanation.lessonAnchor}`;
  const wasCorrect = selectedAnswer === displayCorrect;
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));

  const handleSelect = (option: string) => {
    if (answered) return;
    setSelectedAnswer(option);
    setAnswered(true);
    onAnswer(option === displayCorrect);
  };

  return (
    <div className="space-y-4">
      <p className="text-small text-text-muted">
        {t("practice.questionOf").replace("{current}", num(questionNumber)).replace("{total}", num(totalQuestions))}
      </p>

      <div className="flex items-start justify-between gap-2">
        <h2 id="practice-prompt" className="text-h3 font-bold">{promptText}</h2>
        {speechSupported && (
          <button
            type="button"
            onClick={() => (speaking ? cancel() : speak(promptText, lang))}
            aria-label={speaking ? t("speech.stop") : t("speech.read")}
            aria-pressed={speaking}
            className={cn(
              "inline-flex items-center justify-center w-11 h-11 -my-2 shrink-0 rounded-full transition-colors",
              speaking
                ? "bg-primary/20 text-primary dark:text-primary-light"
                : "text-text-muted hover:text-primary hover:bg-primary/10",
            )}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              {speaking ? (
                <>
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </>
              ) : (
                <line x1="23" y1="9" x2="17" y2="15" />
              )}
            </svg>
          </button>
        )}
      </div>

      <QuranFrame className="text-center">
        <ArabicText text={question.example.arabic} quran size="xl" />
        <div className="mt-3 flex items-center gap-4">
          <AudioPlayer surah={question.example.surah} ayah={question.example.ayah} compact />
          <span className="text-small text-text-muted">
            {formatSurahReference(
              { en: question.example.surah_name_en, ar: question.example.surah_name_ar },
              question.example.surah,
              question.example.ayah,
              lang,
            )}
          </span>
        </div>
      </QuranFrame>

      <div className="grid gap-2" role="group" aria-labelledby="practice-prompt">
        {displayOptions.map((option) => {
          const isCorrect = option === displayCorrect;
          const isSelected = option === selectedAnswer;

          return (
            <button
              key={option}
              type="button"
              onClick={() => handleSelect(option)}
              disabled={answered}
              aria-pressed={isSelected}
              className={cn(
                "flex w-full items-baseline gap-3 text-start p-3 rounded-lg border transition-colors min-h-[48px]",
                !answered && "border-border hover:border-gold hover:bg-bg-subtle",
                answered && isCorrect && "border-ok bg-ok/10",
                answered && isSelected && !isCorrect && "border-err bg-err/10",
                answered && !isSelected && !isCorrect && "border-border text-text-muted"
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "w-5 h-5 self-center rounded-full border flex items-center justify-center text-xs shrink-0",
                  answered && isCorrect && "border-ok text-ok",
                  answered && isSelected && !isCorrect && "border-err text-err",
                  !(answered && (isCorrect || isSelected)) && "border-text-muted/60"
                )}
              >
                {answered && isCorrect && "\u2713"}
                {answered && isSelected && !isCorrect && "\u2717"}
              </span>
              {option}
            </button>
          );
        })}
      </div>

      {answered && (
        <div
          aria-live="polite"
          className={cn(
            "rounded-lg border p-4 space-y-2",
            wasCorrect
              ? "border-ok bg-ok/10"
              : "border-err bg-err/10",
          )}
        >
          <p className={cn("font-bold", wasCorrect ? "text-ok" : "text-err")}>
            {wasCorrect ? t("practice.feedback.correct") : t("practice.feedback.incorrect")}
          </p>
          <p>
            <span className="text-text-muted">{t("practice.feedback.rule")}: </span>
            <span className="font-medium">{displayCorrect}</span>
          </p>
          <p>{explanationText}</p>
          <Link
            href={lessonHref}
            className={cn(
              "inline-flex items-center text-sm font-medium min-h-[44px]",
              wasCorrect
                ? "text-primary dark:text-primary-light hover:underline"
                : "px-3 rounded-lg bg-primary text-on-primary hover:bg-primary-weak transition-colors",
            )}
          >
            {t("practice.feedback.openLesson")}
            <span aria-hidden className="ms-1">{isAr ? "←" : "→"}</span>
          </Link>
        </div>
      )}
    </div>
  );
}
