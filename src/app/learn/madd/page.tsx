"use client";

import { RuleCard } from "@/components/learn/RuleCard";
import { Card } from "@/components/ui/Card";
import { ArabicText } from "@/components/ui/ArabicText";
import { SectionBanner } from "@/components/ui/SectionBanner";
import { LessonNavigation } from "@/components/learn/LessonNavigation";
import { LessonProgress } from "@/components/learn/LessonProgress";
import { useProgress } from "@/hooks/useProgress";
import { useTranslation } from "@/lib/i18n";
import { toArabicIndic } from "@/lib/utils";
import { ruleColor } from "@/lib/tajweed-colors";
import maddData from "@/data/content/madd-rules.json";

// Isolated, or "4-5" would turn into "5-4" in an Arabic line.
function beatsLabel(beats: number | string, isAr: boolean): string {
  const text = String(beats);
  if (!isAr) return text;
  const arabic = toArabicIndic(text.replace(/, or |,\s*|\//g, " أو ").replace("-", "–"));
  return `\u2068${arabic}\u2069`;
}

const SECTIONS = ["madd-letters", ...maddData.types.map((t) => t.id)];

// Badal and leen have no class of their own in the text, so their colours are only used here.
const MADD_COLORS: Record<string, string> = {
  "madd-tabeeee": ruleColor("madda_normal"),
  "madd-muttasil": ruleColor("madda_obligatory"),
  "madd-munfasil": ruleColor("madda_obligatory"),
  "madd-arid": ruleColor("madda_permissible"),
  "madd-lazim": ruleColor("madda_necessary"),
  "madd-badal": "#E06050",
  "madd-leen": "#E8567F",
};

export default function MaddPage() {
  const { markLessonComplete, moduleProgress } = useProgress();
  const progress = moduleProgress("madd");
  const { t, isAr } = useTranslation();

  return (
    <div className="space-y-8">
      <div>
        <SectionBanner
          title={isAr ? maddData.title_ar : maddData.title_en}
          subtitle={isAr ? maddData.title_en : maddData.title_ar}
        />
        <p className="text-small text-text-muted mt-4">
          {isAr ? (maddData.introduction_ar ?? maddData.introduction) : maddData.introduction}
        </p>
      </div>

      <Card id="madd-letters" className="scroll-mt-20">
        <h2 className="font-heading font-semibold text-h2 mb-3">{t("madd.letters")}</h2>
        <div className="flex flex-wrap justify-center gap-6">
          {maddData.madd_letters.map((letter) => (
            <div key={letter.arabic} className="text-center">
              <ArabicText text={letter.arabic} size="xl" className="block" />
              <p className="text-micro font-medium mt-1">{isAr ? (letter.name_ar ?? letter.name_en) : letter.name_en}</p>
              <p className="text-micro text-text-muted">{isAr ? (letter.condition_ar ?? letter.condition) : letter.condition}</p>
            </div>
          ))}
        </div>
      </Card>

      <div className="space-y-4">
        {maddData.types.map((type) => (
          <div key={type.id} id={type.id} className="scroll-mt-20">
            <RuleCard
              titleEn={`${type.title_en} (${beatsLabel(type.beats, false)} beats)`}
              titleAr={`${type.title_ar} (${beatsLabel(type.beats, true)} ${t("ghunnah.beats")})`}
              description={type.description}
              descriptionAr={type.description_ar}
              examples={type.examples}
              color={MADD_COLORS[type.id]}
            />
          </div>
        ))}
      </div>

      <Card variant="ornate">
        <h2 className="font-heading font-semibold text-h2 mb-3">{t("madd.summaryTable")}</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-micro">
            <thead>
              <tr className="border-b border-gold-light/30 dark:border-gold-dark/20">
                <th className="text-start py-2 pe-4 font-semibold">{t("madd.type")}</th>
                <th className="text-center py-2 pe-4 font-semibold">{t("madd.beats")}</th>
                <th className="text-start py-2 font-semibold">{t("madd.trigger")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold-light/20 dark:divide-gold-dark/10">
              {Object.entries(maddData.summary_table).map(([key, val]) => (
                <tr key={key}>
                  <td className="py-2 pe-4 font-medium">{isAr && val.type_ar ? val.type_ar : val.type}</td>
                  <td className="py-2 pe-4 text-center">{beatsLabel(val.beats, isAr)}</td>
                  <td className="py-2 text-text-muted">{isAr && val.trigger_ar ? val.trigger_ar : val.trigger}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <LessonNavigation
        prevHref="/learn/qalqalah"
        prevLabel={{ en: "Qalqalah", ar: "القلقلة" }}
        nextHref="/learn/laam-raa"
        nextLabel={{ en: "Laam & Raa", ar: "اللام والراء" }}
        onMarkComplete={() => markLessonComplete("madd", "madd-main")}
        isComplete={progress.lessonsCompleted.includes("madd-main")}
        practiceModuleId="madd"
      />

      <LessonProgress moduleId="madd" sections={SECTIONS} />
    </div>
  );
}
