"use client";

import { SectionBanner } from "@/components/ui/SectionBanner";
import { LessonNavigation } from "@/components/learn/LessonNavigation";
import { LessonProgress } from "@/components/learn/LessonProgress";
import { MakhrajDiagram } from "@/components/learn/MakhrajDiagram";
import { useProgress } from "@/hooks/useProgress";
import { useTranslation } from "@/lib/i18n";
import { toArabicIndic } from "@/lib/utils";
import makharijData from "@/data/content/makharij.json";

const SECTIONS = ["makharij-overview", ...makharijData.regions.map((r) => r.id)];

export default function MakharijPage() {
  const { markLessonComplete, moduleProgress } = useProgress();
  const progress = moduleProgress("makharij");
  const { t, isAr } = useTranslation();
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));

  return (
    <div className="space-y-8">
      <div id="makharij-overview" className="scroll-mt-20">
        <SectionBanner
          title={isAr ? makharijData.title_ar : makharijData.title_en}
          subtitle={isAr ? makharijData.title_en : makharijData.title_ar}
        />
        <p className="mt-4">
          {isAr ? (makharijData.introduction_ar ?? makharijData.introduction) : makharijData.introduction}
        </p>
        <p className="mt-2 text-small text-text-muted">
          {t("makharij.totals")
            .replace("{points}", num(makharijData.total_points))
            .replace("{letters}", num(makharijData.total_letters))}
        </p>
      </div>

      <section>
        <h2 className="mb-4 font-bold text-h2">{t("makharij.diagram")}</h2>
        <MakhrajDiagram />
      </section>

      <LessonNavigation
        nextHref="/learn/noon-sakinah"
        nextLabel={{ en: "Noon Sakinah", ar: "النون الساكنة والتنوين" }}
        onMarkComplete={() => markLessonComplete("makharij", "makharij-main")}
        isComplete={progress.lessonsCompleted.includes("makharij-main")}
        practiceModuleId="makharij"
      />

      <LessonProgress moduleId="makharij" sections={SECTIONS} />
    </div>
  );
}
