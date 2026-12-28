"use client";

import type { ReactNode } from "react";
import { Prose, quotesQuran } from "@/components/ui/Prose";
import { useTranslation } from "@/lib/i18n";
import type { Ink } from "@/lib/inks";
import { drawn } from "@/lib/quran-text";
import { cn, curly } from "@/lib/utils";
import type { ArabicLetter, QuranicExample } from "@/lib/types";
import { Example } from "./Example";

/** The pieces every lesson is set in. */

export function Paragraph({ children, className }: { children: string; className?: string }) {
  return (
    <p className={cn("max-w-read", quotesQuran(children) && "leading-[1.7]", className)}>
      <Prose>{children}</Prose>
    </p>
  );
}

interface SectionProps {
  id: string;
  title: string;
  /** The same name in the other language. */
  other?: string;
  /** A rule inside a rule. */
  nested?: boolean;
  children: ReactNode;
}

export function Section({ id, title, other, nested, children }: SectionProps) {
  const { isAr } = useTranslation();
  const Heading = nested ? "h3" : "h2";
  return (
    <section id={id} className={cn("scroll-mt-6", nested ? "mt-10 sm:mt-12" : "mt-14 sm:mt-20")}>
      <div className="mb-3 flex flex-wrap items-baseline gap-x-6 print:break-after-avoid">
        <Heading className={cn("font-bold", nested ? "text-h3" : "text-h2")}>{curly(title)}</Heading>
        {other && (
          <span className="text-h3 text-soft" lang={isAr ? "en" : "ar"} dir={isAr ? "ltr" : "rtl"}>
            {curly(other)}
          </span>
        )}
      </div>
      {children}
    </section>
  );
}

// The mushaf leaves the dots off a yaa that ends a word, so one by itself would look like an alif maqsurah.
export const alone = (letter: string) => (letter === "ي" ? "يـ" : letter);

// Two pairs of letters have one name in English, so theirs come with the letter, the way the lessons write them.
const SHARED = ["Haa", "Taa"];

/** A letter's name in the page's language. */
export function LetterName({ letter }: { letter: ArabicLetter }) {
  const { isAr } = useTranslation();
  if (isAr && letter.name_ar) return letter.name_ar;
  if (!SHARED.includes(letter.name_en)) return curly(letter.name_en);
  return (
    <>
      {letter.name_en} (
      <bdi lang="ar" className="font-quran leading-[0]">
        {letter.arabic}
      </bdi>
      )
    </>
  );
}

/** Letters at the size of the examples, with their names under them. */
export function Letters({ letters, ink, bare }: { letters: ArabicLetter[]; ink?: Ink; /** Under a title that already says what they are. */ bare?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className={cn("print:break-inside-avoid", !bare && "mt-6")}>
      {!bare && <h4 className="font-bold">{t("module.letters")}</h4>}
      <ul className="flex flex-wrap gap-x-7 gap-y-3">
        {letters.map((letter) => (
          <li key={letter.arabic + letter.name_en} className="min-w-[2.75rem] text-center">
            <span
              className="block font-letter text-[2.75rem] leading-[1.85]"
              lang="ar"
              style={ink && { color: `var(--letter-${ink})` }}
            >
              {alone(letter.arabic)}
            </span>
            <span className="block text-small text-soft">
              <LetterName letter={letter} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Letters in a line, without their names. */
export function LetterLine({ children }: { children: string }) {
  return (
    <p className="w-fit font-letter text-[2.5rem] leading-[1.6] [word-spacing:0.25em]" lang="ar" dir="rtl">
      {children}
    </p>
  );
}

/** A line people learn by heart to remember the letters. */
export function Mnemonic({ arabic, english }: { arabic: string; english?: string }) {
  const { t, isAr } = useTranslation();
  return (
    <div className="mt-6 flex flex-wrap items-baseline gap-x-6 gap-y-1">
      <h4 className="font-bold">{t("module.mnemonic")}</h4>
      <span className="font-quran text-h2 leading-[1.8]" lang="ar" dir="rtl">
        {drawn(arabic)}
      </span>
      {!isAr && english && (
        <p className="max-w-read text-soft">
          <Prose>{english}</Prose>
        </p>
      )}
    </div>
  );
}

export function Examples({ examples, rule }: { examples: QuranicExample[]; rule?: string }) {
  return (
    <ul className="mt-8 border-b border-line">
      {examples.map((example) => (
        <Example key={`${example.surah}:${example.ayah}:${example.arabic}`} example={example} rule={rule} />
      ))}
    </ul>
  );
}

export function Mistakes({ items, bare }: { items: string[]; bare?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className={cn("max-w-read", !bare && "mt-8")}>
      {!bare && <h4 className="font-bold">{t("module.commonMistakes")}</h4>}
      <Sentences items={items} />
    </div>
  );
}

/** A plain list of sentences. */
export function Sentences({ items }: { items: string[] }) {
  return (
    <ul className="mt-1 list-disc space-y-1.5 ps-6 marker:text-soft">
      {items.map((item) => (
        <li key={item} className={quotesQuran(item) ? "leading-[1.7]" : undefined}>
          <Prose>{item}</Prose>
        </li>
      ))}
    </ul>
  );
}
