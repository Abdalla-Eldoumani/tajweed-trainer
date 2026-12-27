"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { WholeVerse } from "@/components/quran/WholeVerse";
import { Button, ButtonLink } from "@/components/ui/Button";
import { PlayVerse } from "@/components/ui/PlayVerse";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useTags } from "@/hooks/useTags";
import { useVerseNotes } from "@/hooks/useVerseNotes";
import { useTranslation } from "@/lib/i18n";
import { pageForVerse } from "@/lib/navigation";
import { surahName, toArabicIndic } from "@/lib/utils";
import type { SurahHeader } from "@/lib/types";
import { inOrder } from "./MushafIndex";
import { TagEditor } from "./TagEditor";

/** The bookmarked verses themselves, with the reader's own tags and notes beside them. */
export function MushafBookmarks({ surahs }: { surahs: SurahHeader[] }) {
  const { t, isAr } = useTranslation();
  const { list, isBookmarked, toggle, mounted } = useBookmarks();
  const { getTags } = useTags();
  const { getNote } = useVerseNotes();
  const [query, setQuery] = useState("");
  // One that was just taken off the list stays where it was, so that it can go back.
  const [removed, setRemoved] = useState<string[]>([]);

  const verses = useMemo(() => inOrder([...new Set([...list, ...removed])]), [list, removed]);
  const typed = query.trim().toLowerCase();
  const found = verses.filter((key) => {
    const { nameSimple, nameArabic } = surahs[Number(key.split(":")[0]) - 1];
    return [...getTags(key), nameSimple, nameArabic, key, toArabicIndic(key)].join(" ").toLowerCase().includes(typed);
  });

  return (
    <div className={`pb-10 pt-8 sm:pt-10 ${mounted ? "" : "invisible"}`}>
      <h1 className="text-h1 font-bold">{t("mushaf.bookmarksTitle")}</h1>
      {verses.length === 0 ? (
        <>
          <p className="mt-3 max-w-read">{t("mushaf.bookmarksEmpty")}</p>
          <ButtonLink href="/mushaf" className="mt-6">
            {t("mushaf.bookmarksOpenReader")}
          </ButtonLink>
        </>
      ) : (
        <>
          <input
            type="search"
            className="field mb-8 mt-6 sm:w-96"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            dir={query ? "auto" : undefined}
            placeholder={t("bookmarks.find")}
            aria-label={t("bookmarks.find")}
          />
          {found.length === 0 && <p>{t("bookmarks.none")}</p>}
          <ul>
            {found.map((key) => {
              const [surah, ayah] = key.split(":").map(Number);
              const name = surahName(surahs[surah - 1], isAr);
              const kept = isBookmarked(key);
              const note = getNote(key);
              return (
                <li key={key} className="gap-x-12 border-t border-line py-7 md:grid md:grid-cols-[17rem_minmax(0,1fr)] md:grid-rows-[auto_1fr]">
                  <div>
                    <h2 className="text-h3 font-bold">
                      <Link href={`/mushaf/page/${pageForVerse(surah, ayah)}?v=${key}`} className="underline-offset-4 hover:underline">
                        {name} {isAr ? toArabicIndic(key) : key}
                      </Link>
                    </h2>
                    <div className="mt-1 flex flex-wrap gap-x-6">
                      {kept && <PlayVerse surah={surah} ayah={ayah} surahName={name} label={t("player.play")} />}
                      <Button
                        variant="ghost"
                        onClick={() => {
                          if (kept) setRemoved((before) => [...before, key]);
                          toggle(key);
                        }}
                      >
                        {t(kept ? "bookmarks.remove" : "bookmarks.putBack")}
                      </Button>
                    </div>
                  </div>
                  {kept && (
                    <>
                      <div className="mt-4 min-w-0 md:row-span-2 md:mt-0">
                        <WholeVerse verseKey={key} min={30} max={44} align="start" />
                        {note && (
                          <p className="mt-4 whitespace-pre-wrap" dir="auto">
                            {note}
                          </p>
                        )}
                      </div>
                      <div className="mt-2 md:mt-0">
                        <TagEditor verseKey={key} onPick={setQuery} />
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
