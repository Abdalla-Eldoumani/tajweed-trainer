"use client";

import dynamic from "next/dynamic";
import { InkKey } from "@/components/home/InkKey";
import { LessonList } from "@/components/home/LessonList";
import { WhereYouAre } from "@/components/home/WhereYouAre";
import { useTranslation } from "@/lib/i18n";

const DailyVerse = dynamic(() => import("@/components/home/DailyVerse").then((m) => m.DailyVerse), {
  ssr: false,
  loading: () => <div className="h-[34rem] sm:h-[22.75rem]" />,
});

export default function HomePage() {
  const { t } = useTranslation();
  return (
    <>
      <header className="flex flex-wrap items-baseline gap-x-8 gap-y-1 pt-8 sm:pt-10">
        <h1 className="text-h2 font-bold">{t("home.title")}</h1>
        <p className="text-soft">{t("home.subtitle")}</p>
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
