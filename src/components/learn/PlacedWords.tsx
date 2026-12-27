"use client";

import Link from "next/link";
import { useSettings } from "@/hooks/useSettings";
import { useTranslation } from "@/lib/i18n";
import { pageForVerse } from "@/lib/navigation";
import { playPart } from "@/lib/play-part";
import { quotedVerse } from "@/lib/quoted-verses";
import { getVerseSnapshot } from "@/lib/verse-snapshots";
import { locateWords } from "@/lib/verse-words";
import { cn, toArabicIndic } from "@/lib/utils";
import { Quote } from "./Example";

export interface PlacedWord {
  text: string;
  /** Its verse, as "2:30". */
  place: string;
}

/** A word and its place at the end of a line of text: "The letter has a Dammah: طُوبَىٰ (13:29)". */
export function placedWord(line: string): { before: string; word: PlacedWord } | null {
  const match = line.match(/^(?:(.*): )?([^()]+) \(([\d\u0660-\u0669]+:[\d\u0660-\u0669]+)\)$/);
  if (!match) return null;
  const place = match[3].replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
  return { before: match[1] ?? "", word: { text: match[2], place } };
}

interface PlacedWordsProps {
  words: PlacedWord[];
  /** An id in RULE_LETTERS. */
  rule?: string;
  /** The rule is only about the last word of each. */
  lastOnly?: boolean;
  className?: string;
}

/** Words out of the mushaf in a row. Press one to hear it, and its place opens the page it's on. */
export function PlacedWords({ words, rule, lastOnly, className }: PlacedWordsProps) {
  const { t, isAr } = useTranslation();
  const { settings } = useSettings();

  const hear = ({ text, place }: PlacedWord) => {
    const [surah, ayah] = place.split(":").map(Number);
    const at = locateWords(getVerseSnapshot(surah, ayah)?.arabic ?? "", text);
    if (at) void playPart({ surah, ayah, ...at, words: (quotedVerse(place)?.words.length ?? 1) - 1 }, settings);
  };

  return (
    <ul className={cn("flex flex-wrap gap-x-8 gap-y-3", className)}>
      {words.map((word) => {
        const [surah, ayah] = word.place.split(":").map(Number);
        return (
          <li key={word.place + word.text} className="min-w-[7rem] max-w-full flex-1 text-center sm:max-w-[16rem]">
            <button type="button" onClick={() => hear(word)} title={t("home.hearWord")} className="block w-full rounded hover:bg-wash">
              <Quote
                verseKey={word.place}
                quote={word.text}
                marked={lastOnly ? word.text.split(" ").at(-1) : undefined}
                rule={rule}
                min={34}
                max={52}
                noteSize={17}
              />
              <span className="sr-only">{t("home.hearWord")}</span>
            </button>
            <Link href={`/mushaf/page/${pageForVerse(surah, ayah)}?v=${word.place}`} className="link inline-flex min-h-tap items-center text-small text-soft">
              {isAr ? toArabicIndic(word.place) : word.place}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
