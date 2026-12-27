"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Button, ButtonLink } from "@/components/ui/Button";
import { PlayVerse } from "@/components/ui/PlayVerse";
import { WholeVerse } from "@/components/quran/WholeVerse";
import { useMemorization } from "@/hooks/useMemorization";
import { useSettings } from "@/hooks/useSettings";
import { useSmall } from "@/hooks/useSmall";
import type { ExerciseId } from "@/lib/exercises";
import { isInked } from "@/lib/glyphs";
import { useTranslation } from "@/lib/i18n";
import { resolveRevisionReciter } from "@/lib/revision-reciter";
import { surahName, toArabicIndic } from "@/lib/utils";
import surahIndex from "@/data/content/surah-index.json";
import type { SurahHeader } from "@/lib/types";

const SURAHS = surahIndex as SurahHeader[];

interface ExerciseProps {
  id: ExerciseId;
  /** How far it is, as in "3 of 10". */
  at?: string;
  /** For learning, so it works with a verse that nobody knows yet. */
  any?: boolean;
  children: ReactNode;
}

/** The page around an exercise. Most of them have nothing to do without a verse that somebody knows. */
export function Exercise({ id, at, any, children }: ExerciseProps) {
  const { t } = useTranslation();
  const { count, mounted } = useMemorization();
  return (
    <div className="pb-10 pt-6 sm:pt-8">
      <div className="flex items-baseline justify-between gap-6">
        <h1 className="text-h3 font-bold">{t(`heart.${id}`)}</h1>
        {at && <p className="shrink-0">{at}</p>}
      </div>
      {any || !mounted || count > 0 ? (
        <>
          {children}
          <p className="mt-14">
            <Link href="/memorize" className="link inline-flex min-h-tap items-center">
              {t("heart.back")}
            </Link>
          </p>
        </>
      ) : (
        <div className="mt-4">
          <p className="max-w-read">{t("heart.needVerse")}</p>
          <ButtonLink href="/memorize#change" className="mt-6">
            {t("heart.add")}
          </ButtonLink>
        </div>
      )}
    </div>
  );
}

interface VerseProps {
  verseKey: string;
  from?: number;
  to?: number;
  /** The first word to say by heart. */
  covered?: number;
  /** Without its notes, as the verse that another one follows. */
  quiet?: boolean;
}

/** A verse as large as it fits, with its notes once every word is there. */
export function BigVerse({ quiet, ...verse }: VerseProps) {
  const small = useSmall();
  return (
    <div aria-live="polite" className="my-5 sm:my-6">
      <WholeVerse
        {...verse}
        min={small ? 32 : 38}
        max={small ? 56 : quiet ? 48 : 66}
        noteSize={small ? 17 : 19}
        notes={quiet ? undefined : isInked}
        waiting={verse.covered !== undefined}
      />
    </div>
  );
}

/** What to press next. On a phone it stays over the bar of words, or a long verse would push it off the screen. */
export const Actions = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-3 max-sm:sticky max-sm:bottom-[calc(var(--bar)+var(--player))] max-sm:z-10 max-sm:-mx-4 max-sm:border-t max-sm:border-line max-sm:bg-paper max-sm:px-4 max-sm:py-2.5">
    {children}
  </div>
);

/** For a verse that has just been learned. From then on it comes back to be gone over. */
export function KnowIt({ verseKey, ...look }: { verseKey: string; variant?: "outline" | "ghost" }) {
  const { t } = useTranslation();
  const { isMemorized, setMany } = useMemorization();
  if (isMemorized(verseKey)) return null;
  return (
    <Button size="lg" onClick={() => setMany([verseKey], true)} {...look}>
      {t("heart.knowIt")}
    </Button>
  );
}

/** Which verse it is, and its sound. */
export function VersePlace({ verseKey, silent }: { verseKey: string; silent?: boolean }) {
  const { isAr } = useTranslation();
  const { settings } = useSettings();
  const [surah, ayah] = verseKey.split(":").map(Number);
  const name = surahName(SURAHS[surah - 1], isAr);
  return (
    <p className="flex flex-wrap items-center justify-center gap-x-6">
      <span className="inline-flex min-h-tap items-center">
        {name} {isAr ? toArabicIndic(verseKey) : verseKey}
      </span>
      {!silent && <PlayVerse surah={surah} ayah={ayah} surahName={name} reciter={resolveRevisionReciter(settings)} />}
    </p>
  );
}
