"use client";

import { memo } from "react";
import Link from "next/link";
import { useTranslation } from "@/lib/i18n";
import { toArabicIndic } from "@/lib/utils";
import type { LearningModule } from "@/lib/types";
import { RuleDots } from "./RuleDots";

interface ModuleCardProps {
  module: LearningModule;
  lessonDone: boolean;
  quizScore: number | null;
  as?: "h2" | "h3";
}

export const ModuleCard = memo(function ModuleCard({ module, lessonDone, quizScore, as: Heading = "h3" }: ModuleCardProps) {
  const { t, isAr } = useTranslation();
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));

  return (
    <Link href={`/learn/${module.id}`} className="flex gap-3 py-4 transition-colors hover:bg-bg-subtle">
      <span className="w-8 shrink-0 text-center text-h3 font-bold tabular-nums text-text-muted" aria-hidden="true">
        {num(module.order)}
      </span>
      <div className="min-w-0 flex-1 pe-2">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <Heading className="text-h3 font-bold">{isAr ? module.title_ar : module.title_en}</Heading>
          <RuleDots lesson={module.id} />
          <span className="sm:ms-auto text-text-muted">
            <span
              className={isAr ? "text-small" : "font-arabic text-arabic-sm !leading-normal"}
              dir={isAr ? "ltr" : "rtl"}
              lang={isAr ? "en" : "ar"}
            >
              {isAr ? module.title_en : module.title_ar}
            </span>
          </span>
        </div>
        <p className="text-small text-text-muted">
          {isAr && module.description_ar ? module.description_ar : module.description}
        </p>
        {(lessonDone || quizScore !== null) && (
          <p className="mt-1 flex items-center gap-4 text-small font-medium">
            {lessonDone && <span>{t("common.completed")}</span>}
            {quizScore !== null && <span>{t("progress.latestQuiz")}: {num(quizScore)}%</span>}
          </p>
        )}
      </div>
    </Link>
  );
});

ModuleCard.displayName = "ModuleCard";
