"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sentence } from "@/components/ui/Sentence";
import { useMemorization } from "@/hooks/useMemorization";
import { useProgress } from "@/hooks/useProgress";
import { useCount } from "@/lib/count";
import { EXERCISES, type ExerciseId } from "@/lib/exercises";
import { useTranslation } from "@/lib/i18n";
import { memorizedPercent } from "@/lib/memorization-scope";
import { daysInARow } from "@/lib/streak";
import { cn, toArabicIndic } from "@/lib/utils";
import { ChangeKnown } from "./ChangeKnown";
import { Milestones } from "./Milestones";
import { Today } from "./Today";
import { WholeMushaf } from "./WholeMushaf";

/** What somebody knows by heart, and everything there is to keep it and to learn more. */
export function ByHeart() {
  const { t, isAr } = useTranslation();
  const count = useCount();
  const { memorized, count: known, mounted } = useMemorization();
  const { progress } = useProgress();
  const percent = String(memorizedPercent(known));
  const link = (id: ExerciseId) => (
    <Link href={`/memorize/${id}`} className="link">
      {t(`heart.learnNew.${id}`)}
    </Link>
  );

  // Somebody who starts from nothing adds one surah after another, so for them the form stays at the top.
  const [starting, setStarting] = useState<boolean | null>(null);
  if (mounted && starting === null) setStarting(known === 0);

  const [days, setDays] = useState(0);
  const { currentStreak = 0, longestStreak = 0, lastRevisionDate = "" } = progress.memorizationStreak ?? {};
  useEffect(() => setDays(daysInARow(currentStreak, lastRevisionDate)), [currentStreak, lastRevisionDate]);

  return (
    <div className={cn("pb-10 pt-8 sm:pt-10", !mounted && "invisible")}>
      <h1 className="text-h1 font-bold">{t("heart.title")}</h1>
      <p className="mt-3 max-w-read">
        {known === 0
          ? t("heart.none")
          : percent === "100"
            ? t("heart.all")
            : t("heart.known").replace("{verses}", count("verse", known, true)).replace("{percent}", isAr ? toArabicIndic(percent).replace(".", "٫") : percent)}
        {days > 0 && ` ${t("heart.days").replace("{days}", count("day", days, true))}`}
        {days > 0 && longestStreak > days && ` ${t("practice.longest").replace("{days}", count("day", longestStreak))}`}
      </p>

      {starting && <Change title={t("heart.add")} className="mt-8" />}
      {known > 0 ? (
        <>
          <Today known={memorized} />
          <section className="mt-12">
            <h2 className="text-h2 font-bold">{t("heart.exercises")}</h2>
            <ul className="mt-4 gap-x-14 border-b border-line md:columns-2">
              {EXERCISES.map((id) => (
                <li key={id} className="break-inside-avoid border-t border-line">
                  <Link href={`/memorize/${id}`} className="group block py-3 md:min-h-[6.6rem]">
                    <h3 className="text-h3 font-bold underline-offset-[0.2em] group-hover:underline">{t(`heart.${id}`)}</h3>
                    <p className="mt-1 text-soft">{t(`heart.${id}.line`)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <p className="mt-6 max-w-read">
          <Sentence text={t("heart.learnNew")} parts={{ pieces: link("pieces"), repeat: link("repeat") }} />
        </p>
      )}

      <WholeMushaf known={memorized} />
      <Milestones known={memorized} />
      {starting === false && <Change title={t("heart.change")} className="mt-14" />}
    </div>
  );
}

function Change({ title, className }: { title: string; className: string }) {
  const { t } = useTranslation();
  return (
    <section id="change" className={className}>
      <h2 className="mb-3 text-h2 font-bold">{title}</h2>
      <ChangeKnown />
      <p className="mt-4 max-w-read text-soft">{t("heart.inTheMushaf")}</p>
    </section>
  );
}
