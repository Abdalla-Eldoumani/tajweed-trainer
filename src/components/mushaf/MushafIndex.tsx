"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { ArabicText } from "@/components/ui/ArabicText";
import { YounesNarrationPanel } from "@/components/mushaf/YounesNarrationPanel";
import { useSettings } from "@/hooks/useSettings";
import { useTranslation } from "@/lib/i18n";
import { useBookmarks } from "@/hooks/useBookmarks";
import { getProgress } from "@/lib/storage";
import { pageForVerse } from "@/lib/navigation";
import { toArabicIndic, cn } from "@/lib/utils";
import type { SurahHeader, VerseLocation } from "@/lib/types";

interface MushafIndexProps {
  surahs: SurahHeader[];
}

type FilterPlace = "all" | "makkah" | "madinah";

const VERSE_BOOKMARK_PREVIEW = 8;

export function MushafIndex({ surahs }: MushafIndexProps) {
  const { settings } = useSettings();
  const { t, isAr } = useTranslation();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterPlace>("all");

  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const lastPage = settings.lastMushafPage ?? 0;
  const bookmarks = settings.mushafBookmarks ?? [];
  const { list: verseBookmarks, mounted: bmMounted } = useBookmarks();

  const orderedVerseBookmarks = useMemo(
    () =>
      [...verseBookmarks].sort((a, b) => {
        const [sa, aa] = a.split(":").map(Number);
        const [sb, ab] = b.split(":").map(Number);
        return sa - sb || aa - ab;
      }),
    [verseBookmarks],
  );

  const [resumeBySurah, setResumeBySurah] = useState<Record<number, VerseLocation>>({});
  useEffect(() => setResumeBySurah(getProgress().lastReadBySurah ?? {}), []);

  const filteredSurahs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return surahs.filter((s) => {
      if (filter !== "all" && s.revelationPlace !== filter) return false;
      if (!q) return true;
      return (
        s.nameSimple.toLowerCase().includes(q) ||
        s.nameArabic.includes(search.trim()) ||
        String(s.number) === q
      );
    });
  }, [surahs, search, filter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-h1 font-bold">{t("mushaf.title")}</h1>
        <p className="text-text-muted mt-2">{t("mushaf.subtitle")}</p>
      </div>

      {lastPage > 1 && (
        <Card>
          <div className="flex items-center justify-between gap-3">
            <p>{t("mushaf.continueReading").replace("{page}", num(lastPage))}</p>
            <Link
              href={`/mushaf/page/${lastPage}`}
              className="px-4 py-2 min-h-[44px] inline-flex items-center rounded-lg bg-primary text-on-primary text-sm font-medium hover:bg-primary-weak dark:bg-gold dark:text-ink dark:hover:bg-gold-deep"
            >
              {t("mushaf.openReader")}
            </Link>
          </div>
        </Card>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("mushaf.searchSurah")}
          className="flex-1 min-h-[44px] px-3 py-2 rounded-lg bg-bg-card border border-border"
          aria-label={t("mushaf.searchSurah")}
        />
        <div className="flex gap-1 rounded-lg bg-bg-subtle dark:bg-bg-subtle-dark p-1">
          {(["all", "makkah", "madinah"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(k)}
              className={cn(
                "px-3 py-2 text-sm rounded min-h-[44px] font-medium transition-colors",
                filter === k ? "bg-bg-card dark:bg-bg-card-dark text-primary dark:text-primary-light shadow-sm" : "text-text-muted hover:text-text"
              )}
              aria-pressed={filter === k}
            >
              {k === "all" ? t("mushaf.allSurahs") : k === "makkah" ? t("mushaf.makkahSurahs") : t("mushaf.madinahSurahs")}
            </button>
          ))}
        </div>
      </div>

      {bookmarks.length > 0 && (
        <div>
          <h2 className="text-h3 font-bold mb-2">{t("mushaf.bookmarks")}</h2>
          <div className="flex flex-wrap gap-2">
            {bookmarks.map((p) => (
              <Link
                key={p}
                href={`/mushaf/page/${p}`}
                className="inline-flex items-center px-3 min-h-[44px] rounded-lg bg-primary/10 text-primary dark:text-primary-light text-sm font-medium hover:bg-primary/20"
              >
                {t("mushaf.pageNumber")} {num(p)}
              </Link>
            ))}
          </div>
        </div>
      )}

      {bmMounted && verseBookmarks.length > 0 && (
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <h2 className="text-h3 font-bold">{t("mushaf.verseBookmarks")}</h2>
            <Link
              href="/mushaf/bookmarks"
              className="inline-flex items-center min-h-[44px] text-xs font-medium text-primary dark:text-primary-light hover:underline underline-offset-2"
            >
              {t("mushaf.bookmarksViewAll")}
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {orderedVerseBookmarks.slice(0, VERSE_BOOKMARK_PREVIEW).map((vk) => {
              const [sv, av] = vk.split(":").map(Number);
              const meta = surahs.find((s) => s.number === sv);
              const label = meta
                ? `${isAr ? meta.nameArabic : meta.nameSimple} ${num(av)}`
                : vk;
              return (
                <Link
                  key={vk}
                  href={`/mushaf/page/${pageForVerse(sv, av)}?v=${vk}`}
                  className="inline-flex items-center gap-1 px-3 min-h-[44px] rounded-lg bg-primary/10 text-primary dark:bg-primary-light/15 dark:text-primary-light text-sm font-medium hover:bg-primary/20"
                >
                  {label}
                </Link>
              );
            })}
            {verseBookmarks.length > VERSE_BOOKMARK_PREVIEW && (
              <Link
                href="/mushaf/bookmarks"
                className="inline-flex items-center gap-1 px-3 min-h-[44px] rounded-lg bg-bg-subtle dark:bg-bg-subtle-dark text-text-muted text-xs font-medium hover:text-text"
              >
                +{num(verseBookmarks.length - VERSE_BOOKMARK_PREVIEW)}
              </Link>
            )}
          </div>
        </div>
      )}

      <YounesNarrationPanel surahs={surahs} />

      <ol className="grid gap-x-8 sm:grid-cols-2">
        {filteredSurahs.map((s) => {
          // Going back to the surah's own first page isn't worth a second link.
          const resume = resumeBySurah[s.number];
          const canResume = !!resume && resume.page > s.pages[0];
          return (
            <li key={s.number} className="border-b border-border">
              <Link href={`/mushaf/page/${s.pages[0]}`} className="group flex items-center gap-3 py-3">
                <span className="w-8 shrink-0 text-text-muted tabular-nums">{num(s.number)}</span>
                <span className="min-w-0 flex-1">
                  {!isAr && <span className="block font-bold group-hover:underline underline-offset-4">{s.nameSimple}</span>}
                  {isAr && <ArabicText text={s.nameArabic} quran size="sm" className="block" />}
                  <span className="block text-sm text-text-muted">
                    {[
                      t("mushaf.versesCount").replace("{count}", num(s.versesCount)),
                      t(`mushaf.revealedIn.${s.revelationPlace}`),
                      `${t("mushaf.pageNumber")} ${num(s.pages[0])}`,
                    ].join(isAr ? "، " : ", ")}
                  </span>
                </span>
                {!isAr && <ArabicText text={s.nameArabic} quran size="sm" className="shrink-0" />}
              </Link>
              {canResume && (
                <Link
                  href={`/mushaf/page/${resume.page}?v=${resume.verseKey}`}
                  className="mb-3 ms-11 inline-flex items-center min-h-[44px] text-sm font-medium text-primary dark:text-primary-light underline underline-offset-4"
                >
                  {t("mushaf.resumeSurah")
                    .replace("{name}", isAr ? s.nameArabic : s.nameSimple)
                    .replace("{page}", num(resume.page))}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
