"use client";

import { use } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useTranslation } from "@/lib/i18n";
import { MODULES } from "@/components/layout/nav-data";

const QuizSession = dynamic(
  () => import("@/components/practice/QuizSession").then((mod) => ({ default: mod.QuizSession })),
  {
    ssr: false,
    loading: () => <div className="h-64 bg-bg-subtle dark:bg-bg-subtle-dark rounded-xl animate-pulse" />,
  },
);

export default function ModulePracticePage({ params }: { params: Promise<{ module: string }> }) {
  const { t, isAr } = useTranslation();
  const { module: moduleId } = use(params);
  const mod = MODULES.find((m) => m.id === moduleId);

  return (
    <div className="space-y-6">
      <Link
        href="/practice"
        className="text-sm text-primary dark:text-primary-light hover:underline inline-flex items-center min-h-[44px]"
      >
        {isAr ? "→ " : "← "}
        {t("practice.hub.backToHub")}
      </Link>

      <div>
        <h1 className="text-h1 font-bold">{isAr ? mod?.labelAr : mod?.label}</h1>
        <p className="text-sm text-text-muted mt-2">{t("practice.description")}</p>
      </div>

      <QuizSession key={moduleId} moduleFilter={moduleId} mode="random" />
    </div>
  );
}
