"use client";

import { memo } from "react";
import Link from "next/link";
import { ArabicText } from "@/components/ui/ArabicText";
import { TajweedText } from "@/components/ui/TajweedText";
import { AudioPlayer } from "@/components/ui/AudioPlayer";
import { QuranFrame } from "@/components/ui/QuranFrame";
import { useSettings } from "@/hooks/useSettings";
import { useTranslation } from "@/lib/i18n";
import { formatSurahReference } from "@/lib/utils";
import { getVerseSnapshot } from "@/lib/verse-snapshots";
import { markedWords, splitWords } from "@/lib/verse-words";
import { pageForVerse } from "@/lib/navigation";
import type { QuranicExample } from "@/lib/types";

interface ExampleCardProps {
  example: QuranicExample;
  color?: string;
}

export const ExampleCard = memo(function ExampleCard({ example, color }: ExampleCardProps) {
  const { settings } = useSettings();
  const { t, isAr, lang } = useTranslation();

  const translation = isAr && example.translation_ar ? example.translation_ar : example.translation;
  const ruleApplied = isAr && example.rule_applied_ar ? example.rule_applied_ar : example.rule_applied;
  const snapshot = getVerseSnapshot(example.surah, example.ayah);
  const wholeVerse =
    snapshot && splitWords(snapshot.tajweedHtml).filter((w) => w.spoken !== null).length === example.arabic.split(" ").length;

  return (
    <QuranFrame size="sm">
      <div className="space-y-4">
        <div className="text-center">
          {snapshot ? (
            <TajweedText tajweedHtml={snapshot.tajweedHtml} mark={markedWords(snapshot.arabic, example)} size="lg" explainRules />
          ) : (
            <ArabicText text={example.arabic} quran size="lg" />
          )}
        </div>

        <p className="flex flex-wrap items-baseline justify-center gap-x-4 gap-y-1">
          {snapshot && !wholeVerse && <ArabicText text={example.arabic} quran size="sm" />}
          {settings.showTransliteration && !isAr && <span>{example.transliteration}</span>}
          {settings.showTranslation && translation && <span className="text-text-muted">{translation}</span>}
        </p>

        <p className="flex items-baseline gap-2 text-small font-medium">
          {color && <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />}
          {ruleApplied}
        </p>

        <div className="flex flex-wrap items-center gap-x-4">
          <AudioPlayer surah={example.surah} ayah={example.ayah} compact />
          <span className="text-small text-text-muted">
            {formatSurahReference(
              { en: example.surah_name_en, ar: example.surah_name_ar },
              example.surah,
              example.ayah,
              lang,
            )}
          </span>
          <Link
            href={`/mushaf/page/${pageForVerse(example.surah, example.ayah)}?v=${example.surah}:${example.ayah}`}
            className="ms-auto inline-flex items-center min-h-[44px] text-small text-primary dark:text-primary-light underline underline-offset-4 decoration-border hover:decoration-current"
          >
            {t("lesson.openInReader")}
          </Link>
        </div>
      </div>
    </QuranFrame>
  );
});

ExampleCard.displayName = "ExampleCard";
