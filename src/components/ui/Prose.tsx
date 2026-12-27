"use client";

import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { useTranslation } from "@/lib/i18n";
import { pageForVerse } from "@/lib/navigation";
import { drawn, isQuranWord } from "@/lib/quran-text";
import { curly } from "@/lib/utils";
import surahIndex from "@/data/content/surah-index.json";
import type { SurahHeader } from "@/lib/types";

const AYAHS = (surahIndex as SurahHeader[]).map((surah) => surah.versesCount);

// Arabic words with the spaces and joiners between them, and places like 2:30 in either kind of digit.
const ARABIC = "[\\u0600-\\u0659\\u066e-\\u06ff\\u200c\\u200d][\\u0600-\\u0659\\u066e-\\u06ff\\u200c\\u200d ]*[\\u0600-\\u0659\\u066e-\\u06ff\\u200c\\u200d]|[\\u0621-\\u064a]";
const PLACE = "[\\d\\u0660-\\u0669]{1,3}:[\\d\\u0660-\\u0669]{1,3}";
const PIECES = new RegExp(`(${PLACE})|(${ARABIC})`, "g");

const western = (text: string) => text.replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));

/** Whether a sentence has words of the Qur'an in it. Their marks need more room between the lines. */
export const quotesQuran = (text: string) => text.split(/[\s()،,.:]+/).some((word) => isQuranWord(word));

/** A lesson's sentence: Arabic words in the Qur'an's own hand, and each place in it a link to the mushaf. */
export function Prose({ children }: { children: string }) {
  const { isAr } = useTranslation();
  const out: ReactNode[] = [];
  let at = 0;
  for (const match of children.matchAll(PIECES)) {
    const [text, place, arabic] = match;
    out.push(curly(children.slice(at, match.index)));
    at = match.index + text.length;
    out.push(<Fragment key={match.index}>{place ? <Place text={place} /> : isAr ? <Quoted text={arabic} /> : <Run text={arabic} />}</Fragment>);
  }
  out.push(curly(children.slice(at)));
  return <>{out}</>;
}

function Place({ text }: { text: string }) {
  const [surah, ayah] = western(text).split(":").map(Number);
  if (!(ayah >= 1 && ayah <= (AYAHS[surah - 1] ?? 0))) return text;
  return (
    <Link href={`/mushaf/page/${pageForVerse(surah, ayah)}?v=${surah}:${ayah}`} className="link">
      <bdi>{text}</bdi>
    </Link>
  );
}

const Run = ({ text }: { text: string }) => (
  <bdi lang="ar" className="mx-[0.08em] font-quran text-[0.95em] font-normal leading-none">
    {drawn(text)}
  </bdi>
);

// In an Arabic sentence only the words of the Qur'an change hands.
const Quoted = ({ text }: { text: string }) =>
  text.split(" ").map((word, i, all) => (
    <Fragment key={i}>
      {i > 0 && " "}
      {isQuranWord(word, all[i + 1]) ? <span className="font-quran text-[0.95em] font-normal leading-none">{drawn(word)}</span> : word}
    </Fragment>
  ));
