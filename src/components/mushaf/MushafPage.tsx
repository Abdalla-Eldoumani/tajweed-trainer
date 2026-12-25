"use client";

import { Fragment, useEffect, useState } from "react";
import { usePlayer } from "@/hooks/usePlayer";
import { useFollowAlong } from "@/hooks/useFollowAlong";
import { useMemorization } from "@/hooks/useMemorization";
import { useVerseNotes } from "@/hooks/useVerseNotes";
import { useVerseSelection } from "./useVerseSelection";
import { useTranslation } from "@/lib/i18n";
import { wordCount } from "@/lib/follow-along";
import { toArabicIndic, cn } from "@/lib/utils";
import { prefersReducedMotion } from "@/lib/reduced-motion";
import { TajweedText } from "@/components/ui/TajweedText";
import { TajweedFollowText } from "@/components/ui/TajweedFollowText";
import { MushafFrame } from "./MushafFrame";
import { SurahCartouche } from "./SurahCartouche";
import { BismillahLine } from "./BismillahLine";
import type { MushafPageData } from "@/lib/types";

interface MushafPageProps {
  data: MushafPageData;
  /** Blurs the verses marked as memorized, so they can be recalled. */
  memorizationMode?: boolean;
  /** Blurs every verse, and a tap uncovers one. */
  coverPageMode?: boolean;
  /** "surah:ayah" to scroll to, from a lesson's link. */
  targetVerseKey?: string | null;
  onOpenVerse?: (verseKey: string) => void;
  /** Lights the word being recited. */
  followAlong?: boolean;
  /** Covers the verse being recited and uncovers it word by word. */
  revealAsRecited?: boolean;
  /** Dims every verse but the one playing, or the one selected. */
  focusMode?: boolean;
}

export function MushafPage({ data, memorizationMode = false, coverPageMode = false, targetVerseKey = null, onOpenVerse, followAlong = true, revealAsRecited = false, focusMode = false }: MushafPageProps) {
  const { t, isAr } = useTranslation();
  const { isMemorized, mounted } = useMemorization();
  const { hasNote, mounted: notesMounted } = useVerseNotes();
  const { isSelected, count: selectedCount, markedKeys } = useVerseSelection();
  const [revealed, setRevealed] = useState<Set<string>>(new Set());

  const playingKey = usePlayer((s) => {
    if (s.status !== "playing" && s.status !== "loading") return null;
    const c = s.queue[s.index];
    return c ? `${c.surah}:${c.ayah}` : null;
  });

  // Unlike playingKey, this one stays put while the audio is paused.
  const { verseKey: followKey, activeIdx, segments } = useFollowAlong();
  const segmentCount = wordCount(segments ?? []);

  const focusKey = playingKey ?? (selectedCount === 1 ? [...markedKeys][0] : null);

  useEffect(() => {
    if (!targetVerseKey) return;
    const el = document.querySelector(`[data-verse-key="${CSS.escape(targetVerseKey)}"]`);
    if (el) el.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [targetVerseKey, data.pageNumber]);

  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const reveal = (verseKey: string) => setRevealed((prev) => new Set(prev).add(verseKey));

  return (
    <MushafFrame>
      <article
        dir="rtl"
        lang="ar"
        className="font-quran text-arabic-xl !leading-[2.3] text-justify"
        style={{ textAlignLast: "center" }}
      >
        {data.verses.map((v, i) => {
          const prev = i > 0 ? data.verses[i - 1] : null;
          const surahMeta =
            v.ayah === 1 && prev?.surah !== v.surah ? data.surahsOnPage.find((s) => s.number === v.surah) : null;

          const covered =
            ((memorizationMode && mounted && isMemorized(v.verseKey)) || coverPageMode) && !revealed.has(v.verseKey);
          const isPlaying = v.verseKey === playingKey;
          const followHere = followAlong && v.verseKey === followKey && !!segments;
          const noted = notesMounted && hasNote(v.verseKey);
          const describedBy = `open-${v.surah}-${v.ayah}`;
          const verseNumber = isAr ? toArabicIndic(v.verseKey) : v.verseKey;
          const textClass = cn(
            "!leading-[2.3] transition-[filter,opacity] duration-300",
            covered && "blur-md opacity-60",
          );

          const open = () => {
            if (coverPageMode && covered) reveal(v.verseKey);
            else onOpenVerse?.(v.verseKey);
          };

          return (
            <Fragment key={v.verseKey}>
              {surahMeta && (
                <header>
                  <SurahCartouche surah={surahMeta} />
                  <BismillahLine surahNumber={v.surah} />
                </header>
              )}
              <span
                data-verse-key={v.verseKey}
                className={cn(focusMode && focusKey && v.verseKey !== focusKey && "mushaf-verse-dimmed")}
              >
                {/* A <button> can't break across lines, and verses run on from one another. */}
                <span
                  role="button"
                  tabIndex={0}
                  onClick={open}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter" && e.key !== " ") return;
                    e.preventDefault();
                    open();
                  }}
                  aria-describedby={describedBy}
                  aria-current={isPlaying ? "true" : undefined}
                  className={cn(
                    "mushaf-verse",
                    covered && "select-none",
                    isPlaying && "mushaf-verse-playing",
                    isSelected(v.verseKey) && "mushaf-verse-selected",
                  )}
                >
                  {followHere ? (
                    <TajweedFollowText
                      tajweedHtml={v.tajweedHtml}
                      activeIdx={activeIdx}
                      segmentCount={segmentCount}
                      blurUnrevealed={revealAsRecited || covered}
                      className={textClass}
                    />
                  ) : (
                    <TajweedText tajweedHtml={v.tajweedHtml} explainRules className={textClass} />
                  )}
                </span>
                {noted && <span className="inline-block w-1.5 h-1.5 rounded-full bg-gold align-middle" aria-hidden="true" />}
                <span id={describedBy} hidden>
                  {t("mushaf.openVerse").replace("{ref}", verseNumber)}
                  {noted && `, ${t("notes.hasNote")}`}
                </span>
                {covered && (
                  <button
                    type="button"
                    onClick={() => reveal(v.verseKey)}
                    className="ms-1 inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-primary/10 font-body text-micro text-primary dark:text-primary-light align-middle"
                  >
                    {t("mushaf.memorizeReveal")}
                  </button>
                )}{" "}
              </span>
            </Fragment>
          );
        })}
      </article>

      <footer className="mt-6 pt-4 flex items-center justify-between text-xs text-text-muted">
        <span>
          {t("mushaf.juz")} {num(data.juzNumber)}
        </span>
        <span>
          {num(data.pageNumber)} / {num(604)}
        </span>
      </footer>
    </MushafFrame>
  );
}
