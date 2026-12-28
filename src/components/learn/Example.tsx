"use client";

import { memo, useMemo } from "react";
import Link from "next/link";
import { NotedVerse } from "@/components/quran/NotedVerse";
import { PlayWords } from "@/components/quran/PlayWords";
import { Prose } from "@/components/ui/Prose";
import { useLitWord } from "@/hooks/useLitWord";
import { useSettings } from "@/hooks/useSettings";
import { useSmall } from "@/hooks/useSmall";
import type { InkedPart } from "@/lib/glyphs";
import { useTranslation } from "@/lib/i18n";
import { findQuote, inkingOf } from "@/lib/lesson-notes";
import { pageForVerse } from "@/lib/navigation";
import { drawn } from "@/lib/quran-text";
import { quotedVerse } from "@/lib/quoted-verses";
import { getVerseSnapshot } from "@/lib/verse-snapshots";
import { locateWords } from "@/lib/verse-words";
import { curly, formatSurahReference } from "@/lib/utils";
import type { QuranicExample } from "@/lib/types";

interface QuoteProps {
  verseKey: string;
  /** Words copied from the verse. */
  quote: string;
  /** The words in the quote that the rule is about, when it isn't all of them. */
  marked?: string;
  /** An id in RULE_LETTERS. */
  rule?: string;
  min: number;
  max: number;
  noteSize?: number;
  align?: "center" | "start";
  className?: string;
}

/** Words of a verse with one rule's letters inked and noted, and lit up while they're recited. */
export function Quote({ verseKey, quote, marked, rule, min, max, noteSize, align, className }: QuoteProps) {
  const { t } = useTranslation();
  const [surah, ayah] = verseKey.split(":").map(Number);
  const own = useMemo(() => findQuote(verseKey, quote, rule, marked), [verseKey, quote, rule, marked]);

  const lit = useLitWord(surah, ayah, own?.total ?? 0);
  const plain = own?.letters.plain && t(`note.${own.letters.plain}`);
  const notes = useMemo(() => {
    if (!own || own.noted.size === 0) return undefined;
    return (part: InkedPart) => own.noted.has(part) && (plain || true);
  }, [own, plain]);

  // The verse isn't in the site's own data, so there's nothing but its text.
  if (!own) {
    return (
      <p className="text-center font-quran leading-[2]" style={{ fontSize: min }} lang="ar" dir="rtl">
        {drawn(quote)}
      </p>
    );
  }
  const at = lit === null ? null : lit - own.first;
  return (
    <NotedVerse
      page={own.page}
      words={own.words}
      texts={own.texts}
      markup={own.markup}
      inking={inkingOf(own.letters)}
      notes={notes}
      lit={at !== null && at >= 0 && at < own.words.length ? at : null}
      min={min}
      max={max}
      noteSize={noteSize}
      align={align}
      className={className}
    />
  );
}

/** An example in a lesson: the words large, and beside them how they sound, what they mean and where they are. */
export const Example = memo(function Example({ example, rule }: { example: QuranicExample; rule?: string }) {
  const { settings } = useSettings();
  const { t, isAr, lang } = useTranslation();
  const small = useSmall();
  const { surah, ayah, surah_name_en: nameEn, surah_name_ar: nameAr } = example;
  const translation = isAr ? example.translation_ar : example.translation;
  const applied = (isAr && example.rule_applied_ar) || example.rule_applied;
  const snapshot = getVerseSnapshot(surah, ayah);
  const place = snapshot && locateWords(snapshot.arabic, example.arabic);
  const total = (quotedVerse(`${surah}:${ayah}`)?.words.length ?? 1) - 1;
  const player = { surah, ayah, surahName: isAr ? nameAr : nameEn, words: total };

  return (
    <li className="grid items-center gap-x-12 gap-y-2 border-t border-line py-4 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] md:py-8 print:break-inside-avoid print:grid-cols-[19rem_minmax(0,1fr)] print:gap-x-8 print:py-4 print:[--fit:304]">
      <Quote
        verseKey={`${surah}:${ayah}`}
        quote={example.arabic}
        marked={example.highlight_word}
        rule={rule}
        min={40}
        max={small ? 58 : 84}
        noteSize={small ? 17 : 19}
      />
      <div>
        {settings.showTransliteration && !isAr && <p className="text-h3">{curly(example.transliteration)}</p>}
        <p className="flex flex-wrap items-baseline gap-x-5">
          {settings.showTranslation && translation && <span className="text-soft">{curly(translation)}</span>}
          <Link href={`/mushaf/page/${pageForVerse(surah, ayah)}?v=${surah}:${ayah}`} className="link">
            {formatSurahReference({ en: nameEn, ar: nameAr }, surah, ayah, lang)}
          </Link>
        </p>
        <p className="mt-2.5">
          <Prose>{applied}</Prose>
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-6">
          {place && <PlayWords {...player} first={place.first} last={place.last} label={t("lesson.hearIt")} />}
          {(!place || place.last - place.first + 1 < total) && <PlayWords {...player} quiet={!!place} label={t("lesson.hearVerse")} />}
        </div>
      </div>
    </li>
  );
});
