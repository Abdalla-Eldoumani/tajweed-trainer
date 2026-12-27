"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { SurahName } from "@/components/quran/SurahName";
import { ButtonLink } from "@/components/ui/Button";
import { Pick, Sentence } from "@/components/ui/Sentence";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useSettings } from "@/hooks/useSettings";
import { useTranslation } from "@/lib/i18n";
import { pageForJuz, pageForSurah, pageForVerse, TOTAL_JUZ } from "@/lib/navigation";
import { getProgress } from "@/lib/storage";
import { cn, surahName, toArabicIndic } from "@/lib/utils";
import type { SurahHeader, VerseLocation } from "@/lib/types";
import { StoppedListening } from "./StoppedListening";
import { Warsh } from "./Warsh";

const PLACES = ["all", "makkah", "madinah"] as const;
type Place = (typeof PLACES)[number];

/** So many bookmarks fit here. The rest are on their own page. */
const FEW = 8;

/** The list of surahs, like the one at the back of a printed mushaf. */
export function MushafIndex({ surahs }: { surahs: SurahHeader[] }) {
  const { settings } = useSettings();
  const { t, isAr } = useTranslation();
  const [search, setSearch] = useState("");
  const [place, setPlace] = useState<Place>("all");
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));

  const [stopped, setStopped] = useState<Record<number, VerseLocation>>({});
  useEffect(() => setStopped(getProgress().lastReadBySurah ?? {}), []);

  const found = useMemo(() => {
    const typed = search.trim().replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
    const words = typed.toLowerCase();
    return surahs.filter(
      (surah) =>
        (place === "all" || surah.revelationPlace === place) &&
        (words === "" || surah.nameSimple.toLowerCase().includes(words) || surah.nameArabic.includes(typed) || String(surah.number) === typed),
    );
  }, [surahs, search, place]);

  const half = Math.ceil(found.length / 2);
  const last = settings.lastMushafPage ?? 1;

  return (
    <div className="pb-10 pt-8 sm:pt-10 xl:grid xl:grid-cols-[minmax(0,1fr)_24rem] xl:grid-rows-[auto_auto_1fr] xl:gap-x-16">
      <div>
        <h1 className="text-h1 font-bold">{t("mushaf.title")}</h1>
        <p className="mt-2 text-soft">{t("mushaf.subtitle")}</p>
        {last > 1 && (
          <ButtonLink href={`/mushaf/page/${last}`} className="mt-5">
            {t("index.goOn").replace("{page}", num(last))}
          </ButtonLink>
        )}
      </div>

      <Bookmarks surahs={surahs} />

      <div className="min-w-0 xl:row-span-2">
        <div className="mb-3 mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
          <input
            type="search"
            className="field w-full sm:w-80"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("index.find")}
            aria-label={t("index.find")}
          />
          <p>
            <Sentence
              text={t("index.show")}
              parts={{
                which: (
                  <Pick label={t("index.which")} value={place} options={PLACES.map((value) => ({ value, label: t(`index.show.${value}`) }))} onChange={setPlace} />
                ),
              }}
            />
          </p>
        </div>

        {found.length === 0 ? (
          <p className="border-t border-line py-6">{t("index.none")}</p>
        ) : (
          <div className="gap-x-10 md:grid md:grid-cols-2 xl:gap-x-14">
            {[found.slice(0, half), found.slice(half)].map((column, i) => (
              <div key={i}>
                <p aria-hidden="true" className={`flex justify-between py-1 text-small text-soft ${i === 1 ? "max-md:hidden" : ""}`}>
                  <span>{t("index.surah")}</span>
                  <span>{t("mushaf.pageNumber")}</span>
                </p>
                <ol>
                  {column.map((surah) => (
                    <SurahRow key={surah.number} surah={surah} stopped={stopped[surah.number]} />
                  ))}
                </ol>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-14 gap-x-16 space-y-12 md:max-xl:grid md:max-xl:grid-cols-2 md:max-xl:space-y-0 xl:mt-12">
        <section>
          <h2 className="text-h3 font-bold">{t("mushaf.juz")}</h2>
          <ul className="mt-2 grid grid-cols-6">
            {Array.from({ length: TOTAL_JUZ }, (_, i) => i + 1).map((juz) => (
              <li key={juz}>
                <Link href={`/mushaf/page/${pageForJuz(juz)}`} aria-label={`${t("mushaf.juz")} ${num(juz)}`} className="grid min-h-tap place-items-center hover:bg-wash">
                  {num(juz)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <Warsh surahs={surahs} />
      </div>
    </div>
  );
}

function SurahRow({ surah, stopped }: { surah: SurahHeader; stopped?: VerseLocation }) {
  const { t, isAr } = useTranslation();
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const page = pageForSurah(surah.number);
  const facts = [t("mushaf.versesCount").replace("{count}", num(surah.versesCount)), t(`mushaf.revealedIn.${surah.revelationPlace}`)].join(isAr ? "، " : ", ");

  return (
    <li className="border-t border-line">
      <Link href={`/mushaf/page/${page}`} className="group grid grid-cols-[2rem_minmax(0,1fr)_auto_2.25rem] items-center gap-x-1.5 py-2 hover:bg-wash">
        <span className="tabular-nums">{num(surah.number)}</span>
        <span className="min-w-0">
          {!isAr && <span className="block font-bold leading-tight underline-offset-4 group-hover:underline">{surah.nameSimple}</span>}
          {isAr && <SurahName surah={surah} className="py-1 text-[2.5rem]" />}
          <span className="block text-small text-soft">{facts}</span>
        </span>
        <span>{!isAr && <SurahName surah={surah} className="text-[2.3rem]" />}</span>
        <span className="text-end tabular-nums">{num(page)}</span>
      </Link>
      {/* Its own first page isn't worth a second link. */}
      {stopped && stopped.page > page && (
        <Link href={`/mushaf/page/${stopped.page}?v=${stopped.verseKey}`} className="link -mt-1 mb-1 ms-[2.4rem] inline-flex min-h-tap items-center">
          {t("index.stopped").replace("{page}", num(stopped.page))}
        </Link>
      )}
    </li>
  );
}

function Bookmarks({ surahs }: { surahs: SurahHeader[] }) {
  const { settings } = useSettings();
  const { list, mounted } = useBookmarks();
  const { t, isAr } = useTranslation();
  const pages = settings.mushafBookmarks ?? [];
  const verses = useMemo(() => inOrder(list), [list]);
  const comma = isAr ? "، " : ", ";

  return (
    // On a phone it stands over the list of surahs, and with nothing in it only in the way.
    <section className={cn("mt-8 space-y-3 xl:row-span-2 xl:mt-2", !mounted && "invisible", pages.length + verses.length === 0 && "max-xl:hidden")}>
      <h2 className="text-h3 font-bold">{t("mushaf.bookmarks")}</h2>
      {pages.length === 0 && verses.length === 0 && <p className="text-soft">{t("index.noBookmarks")}</p>}
      {pages.length > 0 && (
        <p>
          {t(pages.length === 1 ? "mushaf.pageNumber" : "index.pages")}{" "}
          {pages.map((page, i) => (
            <Fragment key={page}>
              {i > 0 && comma}
              <Link className="link" href={`/mushaf/page/${page}`}>
                {isAr ? toArabicIndic(page) : page}
              </Link>
            </Fragment>
          ))}
        </p>
      )}
      {verses.length > 0 && (
        <>
          <ul>
            {verses.slice(0, FEW).map((key) => {
              const [surah, ayah] = key.split(":").map(Number);
              return (
                <li key={key}>
                  <Link className="link inline-flex min-h-9 items-center" href={`/mushaf/page/${pageForVerse(surah, ayah)}?v=${key}`}>
                    {surahName(surahs[surah - 1], isAr)} {isAr ? toArabicIndic(key) : key}
                  </Link>
                </li>
              );
            })}
          </ul>
          <ButtonLink variant="ghost" href="/mushaf/bookmarks">
            {verses.length > FEW ? t("index.allBookmarks").replace("{n}", isAr ? toArabicIndic(verses.length) : String(verses.length)) : t("index.readBookmarks")}
          </ButtonLink>
        </>
      )}
    </section>
  );
}

/** Verse keys in the order of the mushaf. */
export function inOrder(keys: readonly string[]): string[] {
  return [...keys].sort((a, b) => {
    const [surah, ayah] = a.split(":").map(Number);
    const [otherSurah, otherAyah] = b.split(":").map(Number);
    return surah - otherSurah || ayah - otherAyah;
  });
}
