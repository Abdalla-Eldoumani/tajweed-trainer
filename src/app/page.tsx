"use client";

import dynamic from "next/dynamic";
import { ButtonLink } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ColorLegend } from "@/components/learn/ColorLegend";
import { ModuleCard } from "@/components/learn/ModuleCard";
import { ResumeReading } from "@/components/home/ResumeReading";
import { RevisionDueCard } from "@/components/home/RevisionDueCard";
import { StreakCounter } from "@/components/practice/StreakCounter";
import { useProgress } from "@/hooks/useProgress";
import { useTranslation } from "@/lib/i18n";
import learningPath from "@/data/content/learning-path.json";
import basmala from "@/data/basmala.json";
import type { LearningModule } from "@/lib/types";

// Loaded apart, so the page doesn't wait for the stored verses.
const DailyVerse = dynamic(() => import("@/components/home/DailyVerse").then((m) => m.DailyVerse), { ssr: false });

const modules = learningPath.modules as LearningModule[];

export default function HomePage() {
  const { progress, moduleProgress, getOverallCompletion } = useProgress();
  const { t } = useTranslation();

  const overall = getOverallCompletion(modules.map((m) => m.id));
  const next = modules.find((m) => moduleProgress(m.id).lessonsCompleted.length === 0);
  const startLabel = !next ? t("nav.allModules") : overall > 0 ? t("home.nextLesson") : t("home.startLearning");

  return (
    <div className="space-y-12">
      <header>
        <div className="flex flex-wrap-reverse items-baseline justify-between gap-x-6">
          <h1 className="text-h1 sm:text-display font-bold">{t("home.title")}</h1>
          <div className="ms-auto">
            <p className="font-quran text-arabic-sm text-gold-dark dark:text-gold-light" dir="rtl" lang="ar">
              {basmala.text}
            </p>
          </div>
        </div>
        <p className="mt-3 max-w-xl text-body-lg">{t("home.subtitle")}</p>
        <p className="mt-1 text-small text-text-muted">{t("home.riwaya")}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href={next ? `/learn/${next.id}` : "/learn"} size="lg">{startLabel}</ButtonLink>
          <ButtonLink href="/mushaf" variant="outline" size="lg">{t("mushaf.openReader")}</ButtonLink>
        </div>
      </header>

      {/* The height is held so the lessons don't jump when the verse arrives. */}
      <section className="min-h-[28rem] sm:min-h-[24rem]">
        <DailyVerse />
      </section>

      {overall > 0 && (
        <section aria-label={t("home.yourProgress")} className="flex items-center gap-4">
          <div className="text-h2 font-bold text-primary dark:text-primary-light tabular-nums">{overall}%</div>
          <ProgressBar value={overall} label={t("home.yourProgress")} className="flex-1" />
        </section>
      )}

      <ResumeReading />
      <RevisionDueCard />
      {progress.streaks.currentStreak > 0 && <StreakCounter />}

      <section>
        <SectionHeading className="mb-2">{t("home.learningPath")}</SectionHeading>
        <ol className="divide-y divide-border border-y border-border">
          {modules.map((module) => {
            const modProgress = moduleProgress(module.id);
            const scores = modProgress.quizScores;
            return (
              <li key={module.id}>
                <ModuleCard
                  module={module}
                  lessonDone={modProgress.lessonsCompleted.length > 0}
                  quizScore={scores.length > 0 ? scores[scores.length - 1].score : null}
                />
              </li>
            );
          })}
        </ol>
      </section>

      <ColorLegend />
    </div>
  );
}
