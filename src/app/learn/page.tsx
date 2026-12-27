"use client";

import { LessonList } from "@/components/home/LessonList";
import { Sources } from "@/components/learn/Sources";
import { useTranslation } from "@/lib/i18n";

export default function LearnPage() {
  const { t } = useTranslation();
  return (
    <div className="pt-8 sm:pt-12">
      <h1 className="text-h1 font-bold">{t("learn.title")}</h1>
      <p className="mb-8 mt-3 max-w-read">{t("learn.description")}</p>
      <LessonList as="h2" />
      <div className="border-t border-line pt-6">
        <p className="mb-2">{t("home.riwaya")}</p>
        <Sources />
      </div>
    </div>
  );
}
