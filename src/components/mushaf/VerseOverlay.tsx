"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useTranslation } from "@/lib/i18n";
import { toArabicIndic, cn } from "@/lib/utils";
import { lockBodyScroll, unlockBodyScroll } from "@/lib/scroll-lock";
import { sheetBottomOffset, keyboardBottomOffset } from "@/lib/player-position";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { usePlayer } from "@/hooks/usePlayer";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useMemorization } from "@/hooks/useMemorization";
import { useSettings } from "@/hooks/useSettings";
import { TajweedText } from "@/components/ui/TajweedText";
import { getWordsForChapter } from "@/lib/quran-api";
import { fetchSegments, type WordSegment } from "@/lib/audio-api";
import { rangeBounds } from "@/lib/follow-along";
import type { VerseWord } from "@/lib/types";
import { useVerseSelection } from "./useVerseSelection";
import { VerseNotes } from "./VerseNotes";
import { OverlayInlineControls } from "./OverlayInlineControls";
import type { MushafPageData, ReciterId, SurahHeader } from "@/lib/types";

// Loaded when the panel first opens, so the reader doesn't carry them.
const LazyLine = () => (
  <div
    className="h-4 w-32 rounded bg-bg-subtle dark:bg-bg-subtle-dark animate-pulse motion-reduce:animate-none"
    aria-hidden="true"
  />
);

const ReadingDepth = dynamic(
  () => import("@/components/learn/ReadingDepth").then((m) => ({ default: m.ReadingDepth })),
  { ssr: false, loading: () => <LazyLine /> },
);

const WordByWord = dynamic(
  () => import("@/components/learn/WordByWord").then((m) => ({ default: m.WordByWord })),
  { ssr: false, loading: () => <LazyLine /> },
);

const ReciterCompare = dynamic(
  () => import("./ReciterCompare").then((m) => ({ default: m.ReciterCompare })),
  { ssr: false, loading: () => <LazyLine /> },
);

const RecitationCompare = dynamic(
  () => import("./RecitationCompare").then((m) => ({ default: m.RecitationCompare })),
  { ssr: false, loading: () => <LazyLine /> },
);

const REPEAT_OPTIONS = [0, 2, 3, 5, 10] as const;

// The store clamps to these same values.
const GAP_PRESETS: { seconds: number; key: string }[] = [
  { seconds: 0, key: "player.gap0" },
  { seconds: 1, key: "player.gap1" },
  { seconds: 2, key: "player.gap2" },
  { seconds: 4, key: "player.gap4" },
];

// A selection can be a whole surah, up to 286 verses, and a chip each would stall the page.
const MAX_VISIBLE_CHIPS = 30;

// Drag the handle further than this and the sheet closes or expands. Less is a tap.
const SWIPE_CLOSE_THRESHOLD = 64;

const PlaySolid = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M8 5v14l11-7z" />
  </svg>
);

const PlayFromHereIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M4 5v14l8-7zM13 5v14l8-7z" />
  </svg>
);

const HeartIcon = ({ filled }: { filled: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
);

const BookmarkIcon = ({ filled }: { filled: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
  </svg>
);

const NoteIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z" />
  </svg>
);

const CloseIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const PrevIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M6 5h2v14H6z" />
    <path d="M18 5v14L9 12z" />
  </svg>
);

const NextIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M16 5h2v14h-2z" />
    <path d="M6 5v14l9-7z" />
  </svg>
);

const PlayIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M7 4.5v15l13-7.5z" />
  </svg>
);

const PauseIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M7 5h3.5v14H7z" />
    <path d="M13.5 5H17v14h-3.5z" />
  </svg>
);

const LoadingIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
    <circle cx="5" cy="12" r="2" />
    <circle cx="12" cy="12" r="2" />
    <circle cx="19" cy="12" r="2" />
  </svg>
);

function TransportRow({
  playing,
  loading,
  hasNext,
  hasPrev,
  onPlayPause,
}: {
  playing: boolean;
  loading: boolean;
  hasNext: boolean;
  hasPrev: boolean;
  onPlayPause: () => void;
}) {
  const { t } = useTranslation();
  const playPauseGlyph = loading ? <LoadingIcon /> : playing ? <PauseIcon /> : <PlayIcon />;
  const playPauseLabel = playing ? t("player.pause") : t("player.play");
  return (
    <div className="flex items-center justify-center gap-2">
      <button
        type="button"
        onClick={() => usePlayer.getState().prev()}
        disabled={!hasPrev}
        aria-label={t("player.previous")}
        className="inline-flex items-center justify-center w-11 h-11 rounded-lg text-text-muted disabled:opacity-40 hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark"
      >
        <PrevIcon />
      </button>
      <button
        type="button"
        onClick={onPlayPause}
        aria-label={playPauseLabel}
        title={playPauseLabel}
        className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-primary/10 dark:bg-primary-light/20 text-primary dark:text-primary-light hover:bg-primary/20"
      >
        {playPauseGlyph}
      </button>
      <button
        type="button"
        onClick={() => usePlayer.getState().next()}
        disabled={!hasNext}
        aria-label={t("player.next")}
        className="inline-flex items-center justify-center w-11 h-11 rounded-lg text-text-muted disabled:opacity-40 hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark"
      >
        <NextIcon />
      </button>
    </div>
  );
}

export function ErrorLine({ error }: { error: string }) {
  const { t } = useTranslation();
  const retry = () => {
    const s = usePlayer.getState();
    usePlayer.setState({ status: "loading", error: null, loadToken: s.loadToken + 1 });
  };
  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-small">
      <span className="text-[var(--accent)]">{t(error)}</span>
      <button
        type="button"
        onClick={retry}
        className="font-medium text-primary dark:text-primary-light underline underline-offset-2 hover:no-underline"
      >
        {t("player.tryAgain")}
      </button>
      <Link
        href="/settings"
        className="font-medium text-primary dark:text-primary-light underline underline-offset-2 hover:no-underline"
      >
        {t("audio.changeReciter")}
      </Link>
    </div>
  );
}

function RangePicker({ data }: { data: MushafPageData }) {
  const { t, isAr } = useTranslation();
  const { setRange } = useVerseSelection();
  const [open, setOpen] = useState(false);

  const surahs = data.surahsOnPage;
  const [surah, setSurah] = useState<number>(surahs[0]?.number ?? data.verses[0]?.surah ?? 1);
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(1);

  if (surahs.length === 0) return null;

  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const header = surahs.find((s) => s.number === surah) ?? surahs[0];
  const versesCount = header?.versesCount ?? 1;
  const ayahOptions = Array.from({ length: versesCount }, (_, i) => i + 1);

  const apply = () => {
    setRange(surah, from, to);
    setOpen(false);
  };

  const selectClass =
    "text-micro bg-bg-card dark:bg-bg-card-dark border border-gold-light/40 dark:border-gold-dark/30 rounded-lg px-2 py-2 min-h-[44px] tabular-nums";

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 min-h-[44px] text-small font-medium text-primary dark:text-primary-light hover:underline underline-offset-2"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("transition-transform motion-reduce:transition-none", open && "rotate-90")}>
          <polyline points="9 18 15 12 9 6" />
        </svg>
        {t("player.selectRange")}
      </button>
      {open && (
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-micro text-text-muted">
            {t("player.rangeSurah")}
            <select
              value={surah}
              onChange={(e) => {
                const n = Number(e.target.value);
                setSurah(n);
                setFrom(1);
                setTo(1);
              }}
              className={selectClass}
              aria-label={t("player.rangeSurah")}
            >
              {surahs.map((s) => (
                <option key={s.number} value={s.number}>
                  {isAr ? s.nameArabic : s.nameSimple}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-micro text-text-muted">
            {t("player.rangeStart")}
            <select value={from} onChange={(e) => setFrom(Number(e.target.value))} className={selectClass} aria-label={t("player.rangeStart")}>
              {ayahOptions.map((a) => (
                <option key={a} value={a}>{num(a)}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-micro text-text-muted">
            {t("player.rangeEnd")}
            <select value={to} onChange={(e) => setTo(Number(e.target.value))} className={selectClass} aria-label={t("player.rangeEnd")}>
              {ayahOptions.map((a) => (
                <option key={a} value={a}>{num(a)}</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={apply}
            className="inline-flex items-center min-h-[44px] px-3 rounded-lg bg-primary/10 dark:bg-primary-light/15 text-primary dark:text-primary-light text-small font-medium hover:bg-primary/20 transition-colors motion-reduce:transition-none"
          >
            {t("player.setRange")}
          </button>
        </div>
      )}
    </div>
  );
}

function MultiVerseControls({ data, verseKey }: { data: MushafPageData; verseKey: string }) {
  const { t, isAr } = useTranslation();
  const { set, range, hasSelection, count, resolvedItems, remove, clear, isSelected, toggle } = useVerseSelection();
  const picked = isSelected(verseKey);

  const pickButton = (
    <button
      type="button"
      onClick={() => toggle(verseKey)}
      aria-pressed={picked}
      className={cn(
        "inline-flex items-center min-h-[44px] px-3 rounded-lg text-small font-medium border transition-colors",
        picked
          ? "bg-primary/15 text-primary dark:text-primary-light border-primary/40"
          : "bg-bg-card text-text-muted border-border hover:bg-bg-subtle hover:text-text",
      )}
    >
      {t(picked ? "player.removeFromSelection" : "player.addToSelection")}
    </button>
  );

  const repeatOne = usePlayer((s) => s.repeatOne);
  const loopSelection = usePlayer((s) => s.loopSelection);
  const interVersePause = usePlayer((s) => s.interVersePause);

  if (!hasSelection) {
    return (
      <div className="space-y-2">
        {pickButton}
        <RangePicker data={data} />
      </div>
    );
  }

  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const summary =
    count === 1
      ? t("player.selectionSummaryOne")
      : t("player.selectionSummary").replace("{n}", num(count));

  const allKeys = range
    ? resolvedItems().map((it) => `${it.surah}:${it.ayah}`)
    : set;
  const visibleKeys = allKeys.slice(0, MAX_VISIBLE_CHIPS);
  const overflow = allKeys.length - visibleKeys.length;
  // A range is cleared as a whole. Only a hand-picked set drops verses one by one.
  const chipsRemovable = !range;

  const refOf = (key: string) => {
    const [s, a] = key.split(":").map(Number);
    return isAr ? `${toArabicIndic(s)}:${toArabicIndic(a)}` : `${s}:${a}`;
  };

  const playSelection = () => {
    if (range) {
      usePlayer.getState().playRange(range.surah, range.from, range.to);
      return;
    }
    const items = resolvedItems();
    if (items.length > 0) usePlayer.getState().playSet(items);
  };

  // Stops the audio too, but only when it's this selection that's playing.
  const clearSelection = () => {
    const items = resolvedItems();
    const st = usePlayer.getState();
    const q = st.queue;
    const sameQueue =
      st.status !== "idle" &&
      q.length === items.length &&
      items.length > 0 &&
      items.every((it, i) => q[i] && q[i].surah === it.surah && q[i].ayah === it.ayah);
    if (sameQueue) st.stop();
    clear();
  };

  return (
    <section aria-label={summary} className="space-y-3">
      {!range && pickButton}
      <p className="text-small font-medium tabular-nums text-text dark:text-text-dark">{summary}</p>

      <div className="flex flex-wrap gap-1.5">
        {visibleKeys.map((key) =>
          chipsRemovable ? (
            <button
              key={key}
              type="button"
              onClick={() => remove(key)}
              aria-label={t("player.removeChip").replace("{ref}", refOf(key))}
              title={t("player.removeChip").replace("{ref}", refOf(key))}
              className="group inline-flex items-center min-h-[44px] focus-visible:outline-none"
            >
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 dark:bg-primary-light/15 text-primary dark:text-primary-light ps-2 pe-1.5 py-1 text-micro font-medium tabular-nums group-hover:bg-primary/20 group-focus-visible:ring-2 group-focus-visible:ring-gold group-focus-visible:ring-offset-1">
                <span>{refOf(key)}</span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </span>
            </button>
          ) : (
            <span
              key={key}
              className="inline-flex items-center rounded-full bg-primary/10 dark:bg-primary-light/15 text-primary dark:text-primary-light px-2 py-1 text-micro font-medium tabular-nums"
            >
              {refOf(key)}
            </span>
          ),
        )}
        {overflow > 0 && (
          <span className="inline-flex items-center rounded-full bg-bg-subtle dark:bg-bg-subtle-dark text-text-muted px-2 py-1 text-micro font-medium tabular-nums">
            {t("player.chipMore").replace("{n}", num(overflow))}
          </span>
        )}
      </div>

      <div className="space-y-1.5">
        <p className="text-micro font-medium text-text-muted">{t("player.repeatEach")}</p>
        <div className="flex flex-wrap gap-1.5">
          {REPEAT_OPTIONS.map((n) => {
            const active = repeatOne === n || (n === 0 && repeatOne <= 1);
            return (
              <button
                key={n}
                type="button"
                onClick={() => usePlayer.getState().setRepeatOne(n)}
                aria-pressed={active}
                className={cn(
                  "min-w-[44px] min-h-[44px] px-2 rounded-lg text-small font-medium tabular-nums border transition-colors motion-reduce:transition-none",
                  active
                    ? "bg-primary/15 text-primary dark:text-primary-light border-primary/40"
                    : "bg-bg-card dark:bg-bg-card-dark text-text-muted border-gold-light/40 dark:border-gold-dark/30 hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark",
                )}
              >
                {n === 0 ? t("player.repeatOff") : `×${num(n)}`}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={() => usePlayer.getState().setLoopSelection(!loopSelection)}
        aria-pressed={loopSelection}
        className={cn(
          "inline-flex items-center gap-2 min-h-[44px] px-3 rounded-lg text-small font-medium border transition-colors motion-reduce:transition-none",
          loopSelection
            ? "bg-primary/15 text-primary dark:text-primary-light border-primary/40"
            : "bg-bg-card dark:bg-bg-card-dark text-text-muted border-gold-light/40 dark:border-gold-dark/30 hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark",
        )}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polyline points="17 1 21 5 17 9" />
          <path d="M3 11V9a4 4 0 0 1 4-4h14" />
          <polyline points="7 23 3 19 7 15" />
          <path d="M21 13v2a4 4 0 0 1-4 4H3" />
        </svg>
        {t("player.loopSelection")}
      </button>

      <div className="space-y-1.5">
        <p className="text-micro font-medium text-text-muted">{t("player.gapBetweenVerses")}</p>
        <div className="flex flex-wrap gap-1.5">
          {GAP_PRESETS.map((preset) => {
            const active = interVersePause === preset.seconds;
            return (
              <button
                key={preset.seconds}
                type="button"
                onClick={() => usePlayer.getState().setInterVersePause(preset.seconds)}
                aria-pressed={active}
                className={cn(
                  "min-w-[44px] min-h-[44px] px-2 rounded-lg text-small font-medium tabular-nums border transition-colors motion-reduce:transition-none",
                  active
                    ? "bg-primary/15 text-primary dark:text-primary-light border-primary/40"
                    : "bg-bg-card dark:bg-bg-card-dark text-text-muted border-gold-light/40 dark:border-gold-dark/30 hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark",
                )}
              >
                {t(preset.key)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={playSelection}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-lg bg-primary text-on-primary hover:bg-primary-weak dark:bg-gold dark:text-ink dark:hover:bg-gold-deep text-small font-medium transition-colors motion-reduce:transition-none"
        >
          <PlayIcon />
          {t("player.playSelection")}
        </button>
        <button
          type="button"
          onClick={clearSelection}
          className="inline-flex items-center min-h-[44px] px-3 rounded-lg text-small font-medium text-text-muted border border-gold-light/40 dark:border-gold-dark/30 hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark transition-colors motion-reduce:transition-none"
        >
          {t("player.clearSelection")}
        </button>
      </div>
    </section>
  );
}

// Loops a run of words inside the open verse. Hidden for a reciter without word timings.
function SubVerseLoopControl({ surah, ayah }: { surah: number; ayah: number }) {
  const { t, isAr } = useTranslation();
  const { settings } = useSettings();
  const { wordRange, setWordRange, clearWordRange } = useVerseSelection();
  const [open, setOpen] = useState(false);
  const [segments, setSegments] = useState<WordSegment[] | null>(null);
  const [words, setWords] = useState<VerseWord[]>([]);
  const [ready, setReady] = useState(false);
  const [from, setFrom] = useState(0);
  const [to, setTo] = useState(0);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const loopEngaged = usePlayer((s) => s.subVerseLoop !== null);

  useEffect(() => {
    let alive = true;
    setReady(false);
    setSegments(null);
    Promise.all([
      fetchSegments(surah, ayah, settings.reciter),
      getWordsForChapter(surah).then((map) => map[`${surah}:${ayah}`] ?? []).catch(() => []),
    ]).then(([segs, ws]) => {
      if (!alive) return;
      setSegments(segs);
      setWords(ws);
      const count = segs ? segs.length : 0;
      setFrom(0);
      setTo(count > 0 ? count - 1 : 0);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [surah, ayah, settings.reciter]);

  if (!ready || !segments || segments.length === 0) return null;

  const wordCount = segments.length;
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const labelFor = (i: number) => words[i]?.textUthmani ?? "";
  const wordOptions = Array.from({ length: wordCount }, (_, i) => i);

  const applyLoop = () => {
    const bounds = rangeBounds(segments, from, to);
    if (!bounds) return;
    const count = usePlayer.getState().repeatOne || 3;
    usePlayer.getState().setSubVerseLoop(bounds.startMs, bounds.endMs, count);
    setWordRange(surah, ayah, from, to);
  };

  const stopLoop = () => {
    usePlayer.getState().clearSubVerseLoop();
    clearWordRange();
  };

  const engagedHere =
    mounted &&
    loopEngaged &&
    !!wordRange &&
    wordRange.surah === surah &&
    wordRange.ayah === ayah;

  const selectClass =
    "text-micro bg-bg-card dark:bg-bg-card-dark border border-gold-light/40 dark:border-gold-dark/30 rounded-lg px-2 py-2 min-h-[44px] max-w-[8rem]";

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 min-h-[44px] text-small font-medium text-primary dark:text-primary-light hover:underline underline-offset-2"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("transition-transform motion-reduce:transition-none", open && "rotate-90")}>
          <polyline points="9 18 15 12 9 6" />
        </svg>
        {t("player.subVerseLoop")}
      </button>
      {open && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-1 text-micro text-text-muted">
              {t("player.subVerseFrom")}
              <select
                value={from}
                onChange={(e) => setFrom(Number(e.target.value))}
                className={selectClass}
                aria-label={t("player.subVerseFrom")}
                dir={isAr ? "rtl" : "ltr"}
              >
                {wordOptions.map((i) => (
                  <option key={i} value={i}>
                    {num(i + 1)}. {labelFor(i)}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-micro text-text-muted">
              {t("player.subVerseTo")}
              <select
                value={to}
                onChange={(e) => setTo(Number(e.target.value))}
                className={selectClass}
                aria-label={t("player.subVerseTo")}
                dir={isAr ? "rtl" : "ltr"}
              >
                {wordOptions.map((i) => (
                  <option key={i} value={i}>
                    {num(i + 1)}. {labelFor(i)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={applyLoop}
              aria-pressed={engagedHere}
              className={cn(
                "inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-lg text-small font-medium border transition-colors motion-reduce:transition-none",
                engagedHere
                  ? "bg-primary/15 text-primary dark:text-primary-light border-primary/40"
                  : "bg-primary text-on-primary hover:bg-primary-weak dark:bg-gold dark:text-ink dark:hover:bg-gold-deep border-transparent",
              )}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="17 1 21 5 17 9" />
                <path d="M3 11V9a4 4 0 0 1 4-4h14" />
                <polyline points="7 23 3 19 7 15" />
                <path d="M21 13v2a4 4 0 0 1-4 4H3" />
              </svg>
              {t("player.loopWords")}
            </button>
            {engagedHere && (
              <button
                type="button"
                onClick={stopLoop}
                className="inline-flex items-center min-h-[44px] px-3 rounded-lg text-small font-medium text-text-muted border border-gold-light/40 dark:border-gold-dark/30 hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark transition-colors motion-reduce:transition-none"
              >
                {t("player.stopLoop")}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ReadingDepthSection({
  surah,
  ayah,
  reciter,
  showWordByWord,
}: {
  surah: number;
  ayah: number;
  reciter: ReciterId;
  showWordByWord: boolean;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <div className="border-t border-border pt-4">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 min-h-[44px] text-small font-medium text-primary dark:text-primary-light hover:underline underline-offset-2"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("transition-transform motion-reduce:transition-none", open && "rotate-90")}>
          <polyline points="9 18 15 12 9 6" />
        </svg>
        {t("player.readingDepth")}
      </button>
      {open && (
        <div className="mt-3 space-y-3">
          <ReadingDepth surah={surah} ayah={ayah} />
          {showWordByWord && <WordByWord surah={surah} ayah={ayah} />}
          <RecitationCompare surah={surah} ayah={ayah} reciter={reciter} />
        </div>
      )}
    </div>
  );
}

interface VerseOverlayProps {
  open: boolean;
  onClose: () => void;
  verseKey: string | null;
  data: MushafPageData;
  surahs: SurahHeader[];
  playSingleVerse: (sv: number, av: number) => void;
  playFromVerse: (sv: number, av: number) => void;
  revealAsRecited?: boolean;
  onToggleRevealAsRecited?: () => void;
}

export function VerseOverlay({
  open,
  onClose,
  verseKey,
  data,
  surahs,
  playSingleVerse,
  playFromVerse,
  revealAsRecited,
  onToggleRevealAsRecited,
}: VerseOverlayProps) {
  const { t, isAr } = useTranslation();
  const { settings } = useSettings();
  const { isMemorized, toggle: toggleMemorized, mounted: memMounted } = useMemorization();
  const { isBookmarked: isVerseBookmarked, toggle: toggleVerseBm, mounted: bmMounted } = useBookmarks();
  const status = usePlayer((s) => s.status);
  const hasNext = usePlayer((s) => s.index < s.queue.length - 1);
  const hasPrev = usePlayer((s) => s.index > 0);
  const playerError = usePlayer((s) => s.error);
  const panelRef = useRef<HTMLDivElement>(null);
  const notesRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  // A panel from 1024px up and a bottom sheet below. Null until measured, and nothing is drawn
  // till then.
  const isDesktop = useIsDesktop();
  const isSheet = isDesktop === false;

  const [sheetState, setSheetState] = useState<"peek" | "expanded">("expanded");
  const expanded = sheetState === "expanded";
  const dragRef = useRef<{ startY: number; delta: number } | null>(null);

  useEffect(() => {
    if (open) setSheetState("expanded");
  }, [open]);

  // Clears the tab bar while the sheet is low, and rides above the on-screen keyboard.
  const [bottomOffset, setBottomOffset] = useState(0);
  useEffect(() => {
    if (!open) return;
    const vv = window.visualViewport;
    const recompute = () => {
      const viewport = { width: window.innerWidth, height: window.innerHeight };
      const keyboard = vv
        ? keyboardBottomOffset(window.innerHeight, vv.height, vv.offsetTop)
        : 0;
      setBottomOffset(keyboard > 0 ? keyboard : sheetBottomOffset(viewport, expanded));
    };
    recompute();
    window.addEventListener("resize", recompute);
    window.addEventListener("orientationchange", recompute);
    vv?.addEventListener("resize", recompute);
    vv?.addEventListener("scroll", recompute);
    return () => {
      window.removeEventListener("resize", recompute);
      window.removeEventListener("orientationchange", recompute);
      vv?.removeEventListener("resize", recompute);
      vv?.removeEventListener("scroll", recompute);
    };
  }, [open, expanded]);

  // Swiping down closes the panel and leaves the audio playing.
  const onHandlePointerDown = (e: React.PointerEvent) => {
    dragRef.current = { startY: e.clientY, delta: 0 };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onHandlePointerMove = (e: React.PointerEvent) => {
    if (dragRef.current) dragRef.current.delta = e.clientY - dragRef.current.startY;
  };
  const onHandlePointerUp = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;
    if (drag.delta > SWIPE_CLOSE_THRESHOLD) {
      onClose();
    } else if (drag.delta < -SWIPE_CLOSE_THRESHOLD) {
      setSheetState("expanded");
    } else {
      setSheetState((s) => (s === "peek" ? "expanded" : "peek"));
    }
  };
  // An incoming call cancels the drag. Without this its distance would count toward the next one.
  const onHandlePointerCancel = () => {
    dragRef.current = null;
  };

  const baseId = useId();
  const labelId = `${baseId}-label`;
  const bodyId = `${baseId}-body`;

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (open) {
      openerRef.current = (document.activeElement as HTMLElement) ?? null;
      const id = requestAnimationFrame(() => primaryRef.current?.focus());
      return () => cancelAnimationFrame(id);
    }
    openerRef.current?.focus?.();
    openerRef.current = null;
    return undefined;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    lockBodyScroll();
    return () => unlockBodyScroll();
  }, [open]);

  const trapTab = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab") return;
    const panel = panelRef.current;
    if (!panel) return;
    const focusables = panel.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  // On the container, because a listener on the document would also catch the Escape that closes
  // the jump palette.
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }
    trapTab(e);
  };

  const valid = !!verseKey && /^\d{1,3}:\d{1,3}$/.test(verseKey);
  const [sv, av] = valid ? verseKey!.split(":").map(Number) : [0, 0];
  const header = valid ? surahs.find((s) => s.number === sv) : undefined;
  const surahLabel = header ? (isAr ? header.nameArabic : header.nameSimple) : "";
  const refLabel = valid ? (isAr ? `${toArabicIndic(sv)}:${toArabicIndic(av)}` : `${sv}:${av}`) : "";
  const verse = valid ? data.verses.find((v) => v.surah === sv && v.ayah === av) : undefined;
  const verseMemo = valid && memMounted && isMemorized(verseKey!);
  const verseBm = valid && bmMounted && isVerseBookmarked(verseKey!);

  const goToNote = () => {
    const region = notesRef.current;
    if (!region) return;
    region.scrollIntoView({ block: "nearest" });
    region.querySelector<HTMLElement>(
      'button, textarea, input, a[href], [tabindex]:not([tabindex="-1"])',
    )?.focus();
  };

  const playing = status === "playing";
  const loading = status === "loading";

  // Play means this verse. Resuming whatever was queued last could start a different surah.
  const onTogglePlay = () => {
    const st = usePlayer.getState();
    if (st.status === "playing") {
      st.pause();
      return;
    }
    const cur = st.current();
    if (cur && cur.surah === sv && cur.ayah === av) {
      st.resume();
      return;
    }
    if (valid) playSingleVerse(sv, av);
  };

  const entered = open && isDesktop !== null;

  const content = (
    <div role="presentation" inert={!open}>
      <div
        className={cn(
          "fixed inset-0 z-[60] bg-black/60 transition-opacity [transition-duration:var(--motion-short)] motion-reduce:transition-none",
          entered ? "opacity-100" : "opacity-0",
          open ? "" : "pointer-events-none",
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Clicks beside the dialog fall through to the backdrop, which closes it. */}
      <div
        className={cn(
          "fixed inset-0 z-[60] flex pointer-events-none",
          isSheet ? "items-end justify-center" : "items-center justify-center px-4 py-8",
        )}
        onKeyDown={onKeyDown}
      >
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={labelId}
          aria-describedby={bodyId}
          style={
            isSheet
              ? { bottom: bottomOffset, boxShadow: "0 -8px 32px -16px rgba(16,20,32,0.40)" }
              : { boxShadow: "0 8px 24px -12px rgba(16,20,32,0.30)" }
          }
          className={cn(
            "pointer-events-auto",
            isSheet
              ? // Bottom sheet: full width, top corners rounded, capped height with
                cn(
                  "fixed inset-x-0 z-[60] flex flex-col overflow-y-auto overscroll-contain rounded-t-2xl border-t border-[var(--gold-hairline)] bg-bg-card dark:bg-bg-card-dark px-5 pb-5 safe-bottom transition-[transform,max-height] [transition-duration:var(--motion-short)] motion-reduce:transition-none",
                  expanded ? "max-h-[80vh]" : "max-h-[45vh]",
                )
              : "w-[calc(100%-2rem)] max-w-[560px] max-h-[calc(100vh-4rem)] overflow-y-auto overscroll-contain rounded-xl border border-[var(--gold-hairline)] bg-bg-card dark:bg-bg-card-dark p-6 sm:p-8 transition-[opacity,transform] [transition-duration:var(--motion-medium)] [transition-timing-function:var(--ease-out)] motion-reduce:transition-none",
            entered
              ? "opacity-100 scale-100 translate-y-0"
              : isSheet
                ? "opacity-0 translate-y-full"
                : "opacity-0 scale-[0.98]",
          )}
        >
          {isSheet && (
            <button
              type="button"
              aria-label={t("player.grabHandle")}
              aria-expanded={expanded}
              onPointerDown={onHandlePointerDown}
              onPointerMove={onHandlePointerMove}
              onPointerUp={onHandlePointerUp}
              onPointerCancel={onHandlePointerCancel}
              className="flex items-center justify-center shrink-0 w-full h-11 -mb-2 touch-none"
            >
              <span
                className="block w-9 h-1 rounded-full"
                style={{ backgroundColor: "var(--text-muted)", opacity: 0.4 }}
                aria-hidden="true"
              />
            </button>
          )}

          <div id={labelId}>
            <span className="text-micro font-medium text-text-muted">
              {t("mushaf.verseOverlayTitle")}
            </span>
            <p className="mt-1 font-heading text-h4 font-semibold text-text dark:text-text-dark">
              {surahLabel}{" "}
              <span className="font-mono text-body text-text-muted tabular-nums">{refLabel}</span>
            </p>
          </div>

          {verse && (
            <div id={bodyId} className="mt-3">
              <TajweedText
                tajweedHtml={verse.tajweedHtml}
                className="!text-[1.25rem] !leading-[2.0]"
              />
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-1">
            <button
              ref={primaryRef}
              type="button"
              onClick={() => {
                if (verse) playSingleVerse(sv, av);
              }}
              aria-label={t("player.playVerse")}
              title={t("player.playVerse")}
              className="inline-flex items-center justify-center w-11 h-11 rounded-lg text-primary dark:text-primary-light hover:bg-primary/10 transition-colors"
            >
              <PlaySolid />
            </button>
            <button
              type="button"
              onClick={() => {
                if (valid) playFromVerse(sv, av);
              }}
              aria-label={t("player.playFromHere")}
              title={t("player.playFromHere")}
              className="inline-flex items-center justify-center w-11 h-11 rounded-lg text-primary dark:text-primary-light hover:bg-primary/10 transition-colors"
            >
              <PlayFromHereIcon />
            </button>
            {memMounted && (
              <button
                type="button"
                onClick={() => {
                  if (valid) toggleMemorized(verseKey!);
                }}
                aria-pressed={verseMemo}
                aria-label={verseMemo ? t("mushaf.memorizeUnmark") : t("mushaf.memorizeMark")}
                title={verseMemo ? t("mushaf.memorizeUnmark") : t("mushaf.memorizeMark")}
                className={cn(
                  "inline-flex items-center justify-center w-11 h-11 rounded-lg transition-colors",
                  verseMemo
                    ? "text-primary dark:text-primary-light bg-primary/10"
                    : "text-text-muted hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark",
                )}
              >
                <HeartIcon filled={verseMemo} />
              </button>
            )}
            {bmMounted && (
              <button
                type="button"
                onClick={() => {
                  if (valid) toggleVerseBm(verseKey!);
                }}
                aria-pressed={verseBm}
                aria-label={verseBm ? t("mushaf.bookmarkVerseRemove") : t("mushaf.bookmarkVerse")}
                title={verseBm ? t("mushaf.bookmarkVerseRemove") : t("mushaf.bookmarkVerse")}
                className={cn(
                  "inline-flex items-center justify-center w-11 h-11 rounded-lg transition-colors",
                  verseBm
                    ? "text-gold-dark dark:text-gold-light bg-gold/15"
                    : "text-text-muted hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark",
                )}
              >
                <BookmarkIcon filled={verseBm} />
              </button>
            )}
            <button
              type="button"
              onClick={goToNote}
              aria-label={t("notes.add")}
              title={t("notes.add")}
              className="inline-flex items-center justify-center w-11 h-11 rounded-lg text-text-muted hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark transition-colors"
            >
              <NoteIcon />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("reading.close")}
              title={t("reading.close")}
              className="ms-auto inline-flex items-center justify-center w-11 h-11 rounded-lg text-text-muted hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark transition-colors"
            >
              <CloseIcon />
            </button>
          </div>

          {valid && (
            <section
              aria-label={t("player.selectionControls")}
              className="mt-5 space-y-3 border-t border-border pt-4"
            >
              <TransportRow playing={playing} loading={loading} hasNext={hasNext} hasPrev={hasPrev} onPlayPause={onTogglePlay} />
              <button
                type="button"
                onClick={() => {
                  if (valid) playFromVerse(sv, av);
                }}
                className="inline-flex w-full items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-primary text-on-primary hover:bg-primary-weak dark:bg-gold dark:text-ink dark:hover:bg-gold-deep text-small font-medium transition-colors motion-reduce:transition-none"
              >
                <PlayFromHereIcon />
                {t("player.playSurahFromHere")}
              </button>
              <MultiVerseControls data={data} verseKey={verseKey!} />
              <SubVerseLoopControl key={verseKey!} surah={sv} ayah={av} />
              {playerError && <ErrorLine error={playerError} />}
            </section>
          )}

          {valid && onToggleRevealAsRecited && (
            <div className="mt-3 border-t border-border pt-4">
              <button
                type="button"
                onClick={onToggleRevealAsRecited}
                aria-pressed={!!revealAsRecited}
                aria-label={revealAsRecited ? t("player.revealAsRecitedOff") : t("player.revealAsRecitedOn")}
                title={t("player.revealAsRecitedHint")}
                className={cn(
                  "inline-flex items-center gap-2 min-h-[44px] px-3 rounded-lg text-small font-medium border transition-colors motion-reduce:transition-none",
                  revealAsRecited
                    ? "bg-primary/15 text-primary dark:text-primary-light border-primary/40"
                    : "bg-bg-card dark:bg-bg-card-dark text-text-muted border-gold-light/40 dark:border-gold-dark/30 hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark",
                )}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                {t("player.revealAsRecited")}
              </button>
            </div>
          )}

          {valid && (
            <div className="mt-3 border-t border-border pt-4">
              <OverlayInlineControls />
            </div>
          )}

          {valid && (
            <div className="mt-3">
              <ReciterCompare surah={sv} ayah={av} surahName={surahLabel || null} />
            </div>
          )}

          {valid && (
            <div ref={notesRef} className="mt-3 scroll-mt-4">
              <VerseNotes key={verseKey!} verseKey={verseKey!} />
            </div>
          )}

          {valid && (
            <div className="mt-3">
              <ReadingDepthSection
                key={verseKey!}
                surah={sv}
                ayah={av}
                reciter={settings.reciter}
                showWordByWord={!!settings.showWordByWord}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return mounted ? createPortal(content, document.body) : null;
}
