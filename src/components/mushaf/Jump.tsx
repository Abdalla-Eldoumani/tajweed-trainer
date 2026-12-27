"use client";

import { useMemo, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sheet } from "@/components/ui/Sheet";
import { useTranslation } from "@/lib/i18n";
import { ayahCountForSurah, pageForJuz, pageForSurah, pageForVerse, TOTAL_JUZ, TOTAL_MUSHAF_PAGES } from "@/lib/navigation";
import { surahName, toArabicIndic } from "@/lib/utils";
import type { SurahHeader } from "@/lib/types";

interface JumpProps {
  open: boolean;
  onClose: () => void;
  surahs: SurahHeader[];
}

interface Place {
  key: string;
  href: string;
  name: string;
  /** What's at the end of its line. */
  end: string;
}

/** Any page, juz, surah or verse, by typing or from the list. */
export function Jump({ open, onClose, surahs }: JumpProps) {
  const { t, isAr } = useTranslation();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const pageLabel = (page: number) => t("mushaf.quickJumpPage").replace("{n}", num(page));

  const places = useMemo(() => {
    const surahPlace = (surah: SurahHeader): Place => {
      const page = pageForSurah(surah.number);
      return { key: `s${surah.number}`, href: `/mushaf/page/${page}`, name: `${num(surah.number)}. ${surahName(surah, isAr)}`, end: pageLabel(page) };
    };
    const typed = query.trim().replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
    if (typed === "") return surahs.map(surahPlace);

    const found: Place[] = [];
    const [, surah, ayah] = typed.match(/^(\d{1,3}):(\d{1,3})$/)?.map(Number) ?? [];
    if (surah >= 1 && surah <= 114 && ayah >= 1 && ayah <= ayahCountForSurah(surah)) {
      const page = pageForVerse(surah, ayah);
      const own = surahs[surah - 1];
      const ref = `${surah}:${ayah}`;
      found.push({ key: ref, href: `/mushaf/page/${page}?v=${ref}`, name: `${surahName(own, isAr)} ${isAr ? toArabicIndic(ref) : ref}`, end: pageLabel(page) });
    }
    const number = /^\d+$/.test(typed) ? Number(typed) : 0;
    if (number >= 1 && number <= TOTAL_MUSHAF_PAGES) found.push({ key: "page", href: `/mushaf/page/${number}`, name: pageLabel(number), end: "" });
    if (number >= 1 && number <= TOTAL_JUZ) {
      found.push({ key: "juz", href: `/mushaf/page/${pageForJuz(number)}`, name: `${t("mushaf.juz")} ${num(number)}`, end: pageLabel(pageForJuz(number)) });
    }
    const words = typed.toLowerCase();
    return [
      ...found,
      ...surahs.filter((own) => own.number === number || (number === 0 && (own.nameSimple.toLowerCase().includes(words) || own.nameArabic.includes(typed)))).map(surahPlace),
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps -- t and num only change with the language
  }, [query, surahs, isAr]);

  const close = () => {
    setQuery("");
    onClose();
  };

  // Down from the box into the list, and up and down in it. Enter in the box opens the first one.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const from = event.target as HTMLElement;
    if (event.key === "Enter" && from.tagName === "INPUT" && places[0] && query.trim()) {
      event.preventDefault();
      router.push(places[0].href);
      close();
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const stops = [...event.currentTarget.querySelectorAll<HTMLElement>("input, ol a")];
    stops[Math.max(0, Math.min(stops.length - 1, stops.indexOf(from) + (event.key === "ArrowDown" ? 1 : -1)))]?.focus();
  };

  return (
    <Sheet open={open} onClose={close} title={t("read.jumpTo")}>
      <div onKeyDown={onKeyDown}>
        <input
          autoFocus
          className="field"
          type="text"
          enterKeyHint="go"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("read.jumpWhere")}
          aria-label={t("read.jumpWhere")}
        />
        {query.trim() === "" && (
          <div className="mt-5">
            <h3 className="font-bold">{t("mushaf.juz")}</h3>
            <ul className="mt-1 grid grid-cols-6 sm:grid-cols-10">
              {Array.from({ length: TOTAL_JUZ }, (_, i) => i + 1).map((juz) => (
                <li key={juz}>
                  <Link href={`/mushaf/page/${pageForJuz(juz)}`} onClick={close} aria-label={`${t("mushaf.juz")} ${num(juz)}`} className="grid min-h-tap place-items-center hover:bg-wash">
                    {num(juz)}
                  </Link>
                </li>
              ))}
            </ul>
            <h3 className="mt-4 font-bold">{t("read.surahs")}</h3>
          </div>
        )}
        {places.length === 0 ? (
          <p className="mt-5 text-soft">{t("mushaf.quickJumpNoResults")}</p>
        ) : (
          <ol className="mt-2 border-b border-line">
            {places.map(({ key, href, name, end }) => (
              <li key={key} className="border-t border-line">
                <Link href={href} onClick={close} className="flex min-h-tap items-center justify-between gap-4 hover:bg-wash">
                  <span>{name}</span>
                  <span className="text-small text-soft">{end}</span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Sheet>
  );
}
