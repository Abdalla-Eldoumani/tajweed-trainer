"use client";

import { DailyVerse } from "@/components/home/DailyVerse";
import { InkKey } from "@/components/home/InkKey";
import { LessonList } from "@/components/home/LessonList";
import { WhereYouAre } from "@/components/home/WhereYouAre";
import { useTranslation } from "@/lib/i18n";

export default function HomePage() {
  const { t } = useTranslation();
  return (
    <>
      <header className="gap-x-8 pt-8 sm:pt-10 lg:flex lg:items-baseline">
        <h1 className="text-h2 font-bold lg:whitespace-nowrap">{t("home.title")}</h1>
        <p className="mt-1 text-soft lg:whitespace-nowrap">{t("home.subtitle")}</p>
      </header>

      <DailyVerse />

      <section className="mt-20 sm:mt-24">
        <h2 className="mb-5 text-h2 font-bold">{t("home.fourColours")}</h2>
        <InkKey />
      </section>

      <section className="mt-20 sm:mt-24">
        <h2 className="mb-5 text-h2 font-bold">{t("home.nineLessons")}</h2>
        <LessonList />
        <p className="mt-6 border-t border-line pt-6 text-soft">{t("home.riwaya")}</p>
      </section>

      <WhereYouAre />
    </>
  );
}
