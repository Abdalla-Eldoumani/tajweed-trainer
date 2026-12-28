"use client";

import Link from "next/link";
import { QuotedWords } from "@/components/quran/QuotedWords";
import { useProgress } from "@/hooks/useProgress";
import { useTranslation } from "@/lib/i18n";
import type { Inking } from "@/lib/page-font";
import { toArabicIndic } from "@/lib/utils";
import learningPath from "@/data/content/learning-path.json";
import type { LearningModule } from "@/lib/types";

export const LESSONS = learningPath.modules as LearningModule[];

interface RuleWord {
  verse: string;
  first: number;
  last?: number;
  inking: Inking;
}

// A word that shows the lesson's rule, from a verse the lessons quote. The first lesson is about the letters
// themselves, so it gets the letter Arabic is named after.
const WORDS: Record<string, RuleWord> = {
  "noon-sakinah": { verse: "2:4", first: 4, inking: "nose" },
  "meem-sakinah": { verse: "16:100", first: 7, last: 8, inking: "nose" },
  ghunnah: { verse: "2:28", first: 7, inking: "nose" },
  qalqalah: { verse: "112:1", first: 4, inking: "bounce" },
  madd: { verse: "110:1", first: 2, inking: "hold45" },
  "laam-raa": { verse: "1:6", first: 2, inking: "silent_heavy" },
  "tafkheem-tarqeeq": { verse: "71:15", first: 4, inking: "heavy" },
  waqf: { verse: "2:5", first: 5, inking: "plain" },
};

/** The nine lessons, like the contents page of a book. */
export function LessonList({ as: Heading = "h3" }: { as?: "h2" | "h3" }) {
  const { t, isAr } = useTranslation();
  const { moduleProgress } = useProgress();
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));

  return (
    <ol>
      {LESSONS.map((lesson) => {
        const { lessonsCompleted, quizScores } = moduleProgress(lesson.id);
        const score = quizScores.at(-1)?.score;
        const word = WORDS[lesson.id];
        const facts = [
          lessonsCompleted.length > 0 && t("lesson.done"),
          score !== undefined && t("lesson.lastQuiz").replace("{n}", num(score)),
        ].filter(Boolean);
        return (
          <li key={lesson.id} className="border-t border-line">
            <Link
              href={`/learn/${lesson.id}`}
              className="group grid grid-cols-[1.75rem_minmax(0,1fr)_6.5rem] gap-x-3 py-4 sm:grid-cols-[2.5rem_minmax(0,1fr)_12rem] sm:gap-x-5"
            >
              <span className="text-h3 tabular-nums" aria-hidden="true">
                {num(lesson.order)}
              </span>
              <span className="flex flex-wrap items-baseline gap-x-5 self-start">
                <Heading className="text-h3 font-bold underline-offset-[0.2em] group-hover:underline">
                  {isAr ? lesson.title_ar : lesson.title_en}
                </Heading>
                <span className="text-h3 text-soft" lang={isAr ? "en" : "ar"} dir={isAr ? "ltr" : "rtl"}>
                  {isAr ? lesson.title_en : lesson.title_ar}
                </span>
              </span>
              <span aria-hidden="true" className="flex items-center sm:row-span-2">
                {word ? (
                  <QuotedWords
                    verseKey={word.verse}
                    first={word.first}
                    last={word.last}
                    inking={word.inking}
                    min={26}
                    max={50}
                    align="start"
                    className="min-h-24 w-full"
                  />
                ) : (
                  <span className="w-full text-right font-letter text-[3rem] leading-[1.6]" lang="ar">
                    ض
                  </span>
                )}
              </span>
              <span className="col-start-2 col-end-4 mt-1 max-w-[38rem] sm:col-end-3">
                <span className="block text-soft">{isAr ? (lesson.description_ar ?? lesson.description) : lesson.description}</span>
                {facts.length > 0 && <span className="block">{facts.join(isAr ? "، " : ", ")}</span>}
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
