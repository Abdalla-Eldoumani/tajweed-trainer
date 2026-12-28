"use client";

import type { ReactNode } from "react";
import { QuotedWords } from "@/components/quran/QuotedWords";
import { useTranslation } from "@/lib/i18n";
import type { Ink } from "@/lib/inks";
import type { InkedPart } from "@/lib/glyphs";
import { playWords } from "@/lib/word-audio";

interface KeyWord {
  ink: Ink;
  verse: string;
  word: number;
}

// Each word shows its ink once, and comes from a verse the lessons quote.
const LINES: { name: string; inks: Ink[]; words: KeyWord[] }[] = [
  {
    name: "red",
    inks: ["hold45"],
    words: [
      { ink: "hold2", verse: "39:34", word: 6 },
      { ink: "hold246", verse: "2:30", word: 28 },
      { ink: "hold45", verse: "110:1", word: 2 },
      { ink: "hold6", verse: "69:1", word: 1 },
    ],
  },
  { name: "green", inks: ["nose"], words: [{ ink: "nose", verse: "2:6", word: 1 }] },
  {
    name: "blue",
    inks: ["heavy", "bounce"],
    words: [
      { ink: "heavy", verse: "2:30", word: 2 },
      { ink: "bounce", verse: "112:1", word: 4 },
    ],
  },
  { name: "grey", inks: ["silent"], words: [{ ink: "silent", verse: "2:9", word: 4 }] },
];

function Inked({ ink, children }: { ink: Ink; children: ReactNode }) {
  return <strong style={{ color: `var(--note-${ink})` }}>{children}</strong>;
}

/** The whole system in four lines, each with words from the Qur'an that say themselves when pressed. */
export function InkKey() {
  const { t } = useTranslation();
  return (
    <dl>
      {LINES.map(({ name, inks, words }) => (
        <div key={name} className="grid gap-x-10 border-t border-line py-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          {/* These two meet in the middle, beside the words. */}
          <dt className="max-w-[24rem] self-end text-h2">
            <Inked ink={inks[0]}>{t(`key.${name}`)}</Inked>
          </dt>
          <dd className="max-w-[24rem] self-start max-md:mb-1">{t(`key.${name}.means`)}</dd>
          <dd className="grid grid-cols-2 gap-x-2 gap-y-3 sm:grid-cols-4 md:col-start-2 md:row-span-2 md:row-start-1">
            {words.map((word) => (
              <KeyWordButton key={word.ink} {...word} />
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function KeyWordButton({ ink, verse, word }: KeyWord) {
  const { t } = useTranslation();
  const [surah, ayah] = verse.split(":").map(Number);
  return (
    <button
      type="button"
      onClick={() => playWords(surah, ayah, word)}
      title={t("home.hearWord")}
      className="rounded pb-1.5 transition-colors hover:bg-wash"
    >
      {/* The tallest of these words, so nothing moves when they come. */}
      <QuotedWords verseKey={verse} first={word} min={40} max={56} inking={ink} notes={(part: InkedPart) => part.ink === ink} className="min-h-[8.6rem]" />
      <span className="sr-only">{t("home.hearWord")}</span>
    </button>
  );
}
