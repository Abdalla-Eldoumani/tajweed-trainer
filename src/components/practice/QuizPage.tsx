"use client";

import dynamic from "next/dynamic";
import { LESSONS } from "@/components/home/LessonList";
import { Blank } from "@/components/layout/Blank";
import { useTranslation } from "@/lib/i18n";
import { curly } from "@/lib/utils";

// The questions are picked by chance, so the server can't draw the first one.
const Quiz = dynamic(() => import("./Quiz").then((m) => m.Quiz), { ssr: false, loading: Blank });

export function QuizPage({ of }: { of: string }) {
  const { t, isAr } = useTranslation();
  const lesson = LESSONS.find(({ id }) => id === of);
  const title = lesson ? curly(isAr ? lesson.title_ar : lesson.title_en) : t(of === "review" ? "review.title" : "practice.mixed");
  return <Quiz key={of} of={of} title={title} />;
}
