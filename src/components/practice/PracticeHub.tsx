"use client";

import { StreakCounter } from "@/components/practice/StreakCounter";
import { PracticeModuleCard } from "@/components/practice/PracticeModuleCard";
import { useTranslation } from "@/lib/i18n";
import { useProgress } from "@/hooks/useProgress";
import { useReviews } from "@/hooks/useReviews";
import { MODULES } from "@/components/layout/nav-data";

interface PracticeHubProps {
  counts: Record<string, number>;
  totalQuestions: number;
}

export function PracticeHub({ counts, totalQuestions }: PracticeHubProps) {
  const { t, isAr } = useTranslation();
  const { progress } = useProgress();
  const { due } = useReviews().stats();
  const lastScore = (id: string) => progress.modules[id]?.quizScores.at(-1)?.score ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-h1 font-bold">{t("practice.hub.title")}</h1>
        <p className="text-text-muted mt-2">{t("practice.hub.subtitle")}</p>
      </div>

      {progress.streaks.currentStreak > 0 && <StreakCounter />}

      <ul className="divide-y divide-border border-y border-border">
        {due > 0 && (
          <li>
            <PracticeModuleCard
              href="/practice/review"
              title={t("review.title")}
              description={t("practice.hub.reviewDesc")}
              questionCount={due}
              lastScore={lastScore("review")}
            />
          </li>
        )}
        <li>
          <PracticeModuleCard
            href="/practice/mixed"
            title={t("practice.hub.mixedTitle")}
            description={t("practice.hub.mixedDesc")}
            questionCount={totalQuestions}
            lastScore={lastScore("mixed")}
          />
        </li>
        {MODULES.map((mod) => (
          <li key={mod.id}>
            <PracticeModuleCard
              href={`/practice/${mod.id}`}
              title={isAr ? mod.labelAr : mod.label}
              questionCount={counts[mod.id]}
              lastScore={lastScore(mod.id)}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
