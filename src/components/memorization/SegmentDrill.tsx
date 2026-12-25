"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { TajweedText } from "@/components/ui/TajweedText";
import { useMemorization } from "@/hooks/useMemorization";
import { useMemorizationReviews } from "@/hooks/useMemorizationReviews";
import { useSettings } from "@/hooks/useSettings";
import { usePlayer } from "@/hooks/usePlayer";
import { useTranslation } from "@/lib/i18n";
import { getVerseSnapshotByKey } from "@/lib/verse-snapshots";
import { getTajweedSurah, getBundledChaptersIndex, getWordsForChapter } from "@/lib/quran-api";
import { fetchSegments, type WordSegment } from "@/lib/audio-api";
import { resolveRevisionReciter } from "@/lib/revision-reciter";
import { canAlign, rangeBounds } from "@/lib/follow-along";
import {
  splitIntoChunks,
  DEFAULT_CHUNK_SIZE,
  CHUNK_SIZE_PRESETS,
  type WordChunk,
} from "@/lib/verse-segments";
import { toArabicIndic, cn } from "@/lib/utils";
import { WordWindow } from "./WordWindow";
import type { RecallGrade, VerseWord } from "@/lib/types";

const SURAHS = getBundledChaptersIndex();
const SURAH_BY_NUMBER = new Map(SURAHS.map((s) => [s.number, s]));

const SELECT_CLASS =
  "w-full text-small bg-bg-card dark:bg-bg-card-dark border border-gold-light/40 dark:border-gold-dark/30 rounded-lg px-2 py-2 min-h-[44px]";

// By number, so 2:10 comes after 2:9.
function compareVerseKeys(a: string, b: string): number {
  const [sa, aa] = a.split(":").map(Number);
  const [sb, ab] = b.split(":").map(Number);
  return sa - sb || aa - ab;
}

// Taken once when the drill starts, so unmarking a verse halfway through doesn't disturb it.
interface DrillSession {
  verseKey: string;
  surah: number;
  ayah: number;
  surahLabel: string;
  refLabel: string;
  realWords: VerseWord[];
  realWordCount: number;
  tajweedHtml: string;
  chunks: WordChunk[];
  segments: WordSegment[] | null;
  aligned: boolean;
}

type Phase = "picker" | "loading" | "error" | "drill" | "chain" | "grade";

// Pick a memorized verse, learn it a few words at a time, join the pieces up, then grade the whole
// verse once if you want to.
export function SegmentDrill() {
  const { t, isAr } = useTranslation();
  const { memorized, mounted } = useMemorization();
  const { recordReview, preview } = useMemorizationReviews();
  const { settings } = useSettings();

  const [selectedKey, setSelectedKey] = useState("");
  const [chunkSize, setChunkSize] = useState<number>(DEFAULT_CHUNK_SIZE);
  const [phase, setPhase] = useState<Phase>("picker");
  const [session, setSession] = useState<DrillSession | null>(null);
  const [chunkIndex, setChunkIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const continueRef = useRef<HTMLButtonElement | null>(null);
  const revealRef = useRef<HTMLButtonElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  // So a slow load can't replace a newer one.
  const loadSeq = useRef(0);

  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));

  const verseMeta = useCallback(
    (key: string) => {
      const [s, a] = key.split(":").map(Number);
      const header = SURAH_BY_NUMBER.get(s);
      const surahLabel = header ? (isAr ? header.nameArabic : header.nameSimple) : "";
      const refLabel = isAr ? `${toArabicIndic(s)}:${toArabicIndic(a)}` : `${s}:${a}`;
      return { surahLabel, refLabel };
    },
    [isAr],
  );

  // Falls back to the first verse when the chosen one is no longer memorized.
  const memorizedList = useMemo(
    () => Array.from(memorized).sort(compareVerseKeys),
    [memorized],
  );
  const effectiveKey = memorizedList.includes(selectedKey)
    ? selectedKey
    : memorizedList[0] ?? "";

  // Timings and audio have to come from the same reciter.
  const revisionReciter = resolveRevisionReciter(settings);

  const reset = useCallback(() => {
    loadSeq.current += 1;
    setPhase("picker");
    setSession(null);
    setChunkIndex(0);
    setRevealed(false);
  }, []);

  // A verse too short to split goes straight to the grade.
  const start = useCallback(async () => {
    const key = effectiveKey;
    if (!key) return;
    const seq = ++loadSeq.current;
    const [surah, ayah] = key.split(":").map(Number);
    setSession(null);
    setChunkIndex(0);
    setRevealed(false);
    setPhase("loading");
    try {
      const snapshot = getVerseSnapshotByKey(key);
      const [wordsByKey, tajweedHtml, segments] = await Promise.all([
        getWordsForChapter(surah),
        snapshot
          ? Promise.resolve(snapshot.tajweedHtml)
          : getTajweedSurah(surah).then(
              (verses) => verses.find((v) => v.verseKey === key)?.tajweedHtml ?? null,
            ),
        fetchSegments(surah, ayah, revisionReciter),
      ]);
      if (seq !== loadSeq.current) return;
      const realWords = wordsByKey[key] ?? [];
      const realWordCount = realWords.length;
      if (!tajweedHtml || realWordCount === 0) {
        setPhase("error");
        return;
      }
      const chunks = splitIntoChunks(realWordCount, chunkSize);
      // Without one timing per word, a chunk plays the whole verse.
      const aligned = !!segments && canAlign(segments.length, realWordCount);
      const meta = verseMeta(key);
      setSession({
        verseKey: key,
        surah,
        ayah,
        surahLabel: meta.surahLabel,
        refLabel: meta.refLabel,
        realWords,
        realWordCount,
        tajweedHtml,
        chunks,
        segments,
        aligned,
      });
      setPhase(chunks.length > 1 ? "drill" : "grade");
    } catch {
      if (seq === loadSeq.current) setPhase("error");
    }
  }, [effectiveKey, chunkSize, revisionReciter, verseMeta]);

  const playChunk = useCallback(
    (startWordIdx: number, endWordIdx: number) => {
      if (!session) return;
      const bounds =
        session.aligned && session.segments
          ? rangeBounds(session.segments, startWordIdx, endWordIdx)
          : null;
      usePlayer.getState().playVerse(session.surah, session.ayah, {
        reciter: revisionReciter,
        speed: settings.playbackSpeed,
        surahName: session.surahLabel || null,
      });
      if (bounds) usePlayer.getState().setSubVerseLoop(bounds.startMs, bounds.endMs, 1);
    },
    [session, revisionReciter, settings.playbackSpeed],
  );

  const submitGrade = useCallback(
    (g: RecallGrade) => {
      if (!session) return;
      recordReview(session.verseKey, g);
      reset();
    },
    [session, recordReview, reset],
  );

  const advanceDrill = useCallback(() => {
    if (!session) return;
    if (chunkIndex < session.chunks.length - 1) {
      setChunkIndex(chunkIndex + 1);
      return;
    }
    // A verse that wasn't split never gets here.
    setChunkIndex(0);
    setRevealed(false);
    setPhase("chain");
  }, [session, chunkIndex]);

  const advanceChain = useCallback(() => {
    if (!session) return;
    if (chunkIndex < session.chunks.length - 2) {
      setChunkIndex(chunkIndex + 1);
      setRevealed(false);
      return;
    }
    setPhase("grade");
  }, [session, chunkIndex]);

  // Moving on removes the focused button, so put the focus on the next one.
  useEffect(() => {
    if (phase === "picker" || phase === "loading" || phase === "error") return;
    if (phase === "chain" && !revealed) revealRef.current?.focus();
    else continueRef.current?.focus();
  }, [phase, revealed, chunkIndex]);

  // Keys 1 to 4 grade. /progress shows several drills together, so only the one holding the focus
  // listens.
  useEffect(() => {
    if (phase !== "grade" || !session) return;
    const KEY_TO_GRADE: Record<string, RecallGrade> = {
      "1": "again",
      "2": "hard",
      "3": "good",
      "4": "easy",
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (!rootRef.current?.contains(document.activeElement)) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      const g = KEY_TO_GRADE[e.key];
      if (!g) return;
      e.preventDefault();
      submitGrade(g);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [phase, session, submitGrade]);

  // The server doesn't know what's memorized.
  if (!mounted) return null;

  if (phase === "picker") {
    return (
      <Card className="space-y-4">
        <div className="space-y-1 text-center">
          <h3 className="font-heading text-lg font-semibold">{t("segment.title")}</h3>
          <p className="text-sm text-text-muted">{t("segment.description")}</p>
        </div>
        {memorizedList.length === 0 ? (
          <p className="text-center text-sm text-text-muted">{t("segment.empty")}</p>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="segment-verse" className="block text-sm font-medium">
                {t("segment.pickVerse")}
              </label>
              <select
                id="segment-verse"
                value={effectiveKey}
                onChange={(e) => setSelectedKey(e.target.value)}
                aria-label={t("segment.pickVerse")}
                className={SELECT_CLASS}
              >
                {memorizedList.map((key) => {
                  const m = verseMeta(key);
                  return (
                    <option key={key} value={key}>
                      {m.surahLabel} {m.refLabel}
                    </option>
                  );
                })}
              </select>
            </div>
            <div className="space-y-1">
              <span className="block text-sm font-medium">{t("segment.chunkSize")}</span>
              <div role="group" aria-label={t("segment.chunkSize")} className="flex flex-wrap gap-2">
                {CHUNK_SIZE_PRESETS.map((size) => (
                  <Button
                    key={size}
                    variant={chunkSize === size ? "primary" : "outline"}
                    size="sm"
                    onClick={() => setChunkSize(size)}
                    aria-pressed={chunkSize === size}
                    className="tabular-nums"
                  >
                    {num(size)}
                  </Button>
                ))}
              </div>
            </div>
            <div className="text-center">
              <Button onClick={start} size="lg">
                {t("segment.startDrill")}
              </Button>
            </div>
          </div>
        )}
      </Card>
    );
  }

  if (phase === "loading") {
    return (
      <Card className="space-y-4">
        <TajweedText tajweedHtml="" loading className="block text-center" />
      </Card>
    );
  }

  if (phase === "error" || !session) {
    return (
      <Card className="space-y-4 text-center">
        <p className="text-sm text-text-muted">{t("reading.unavailable")}</p>
        <Button onClick={reset}>{t("practice.tryAgain")}</Button>
      </Card>
    );
  }

  const chunks = session.chunks;
  const current = chunks[chunkIndex];

  const intervals = preview(session.verseKey);
  const gradeButtons: {
    grade: RecallGrade;
    labelKey: string;
    variant: "primary" | "outline";
    className: string;
    ref?: React.Ref<HTMLButtonElement>;
  }[] = [
    {
      grade: "again",
      labelKey: "memorize.gradeAgain",
      variant: "primary",
      className:
        "bg-accent text-white hover:bg-accent/90 dark:bg-accent dark:text-white dark:hover:bg-accent/90",
    },
    { grade: "hard", labelKey: "memorize.gradeHard", variant: "outline", className: "" },
    { grade: "good", labelKey: "memorize.gradeGood", variant: "primary", className: "", ref: continueRef },
    {
      grade: "easy",
      labelKey: "memorize.gradeEasy",
      variant: "primary",
      className: "bg-gold text-ink hover:bg-gold-deep",
    },
  ];

  return (
    <Card ref={rootRef} role="region" aria-label={t("segment.title")} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-heading font-semibold">
          {session.surahLabel} <span className="font-mono text-xs text-text-muted">{session.refLabel}</span>
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            phase === "grade"
              ? playChunk(0, session.realWordCount - 1)
              : playChunk(current.startWordIdx, current.endWordIdx)
          }
          aria-label={t("player.playVerse")}
        >
          {t("player.playVerse")}
        </Button>
      </div>

      {phase === "drill" && (
        <>
          <ProgressBar value={chunkIndex + 1} max={chunks.length} showLabel />
          <p className="text-center text-sm font-heading font-semibold">{t("segment.drillProgress")}</p>
          <WordWindow
            tajweedHtml={session.tajweedHtml}
            words={session.realWords}
            start={current.startWordIdx}
            end={current.endWordIdx}
          />
          <Button ref={continueRef} onClick={advanceDrill} size="lg" className="w-full">
            {chunkIndex < chunks.length - 1 ? t("segment.nextChunk") : t("segment.beginChain")}
          </Button>
        </>
      )}

      {phase === "chain" && (
        <>
          <ProgressBar value={chunkIndex + 1} max={Math.max(1, chunks.length - 1)} showLabel />
          <p className="text-center text-sm font-heading font-semibold">{t("segment.chainProgress")}</p>
          <WordWindow
            tajweedHtml={session.tajweedHtml}
            words={session.realWords}
            start={0}
            end={(revealed ? chunks[chunkIndex + 1] : chunks[chunkIndex]).endWordIdx}
          />
          {!revealed ? (
            <Button ref={revealRef} onClick={() => setRevealed(true)} size="lg" className="w-full">
              {t("segment.reveal")}
            </Button>
          ) : (
            <Button ref={continueRef} onClick={advanceChain} size="lg" className="w-full">
              {chunkIndex < chunks.length - 2 ? t("segment.nextChunk") : t("segment.finish")}
            </Button>
          )}
        </>
      )}

      {phase === "grade" && (
        <>
          {chunks.length === 1 && (
            <p className="text-center text-sm text-text-muted">{t("segment.noSplit")}</p>
          )}
          <WordWindow
            tajweedHtml={session.tajweedHtml}
            words={session.realWords}
            start={0}
            end={session.realWordCount - 1}
          />
          <p className="text-center text-sm font-heading font-semibold">{t("segment.gradePrompt")}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {gradeButtons.map(({ grade: g, labelKey, variant, className, ref }) => {
              const label = t(labelKey);
              const intervalText = t("memorize.gradeIntervalDays").replace("{n}", num(intervals[g]));
              return (
                <Button
                  key={g}
                  ref={ref}
                  variant={variant}
                  onClick={() => submitGrade(g)}
                  aria-label={`${label} · ${intervalText}`}
                  className={cn("h-auto min-h-[52px] flex-col gap-0.5 py-2", className)}
                >
                  <span className="font-medium">{label}</span>
                  <span className="text-xs font-normal opacity-80 tabular-nums">{intervalText}</span>
                </Button>
              );
            })}
          </div>
          <Button variant="ghost" onClick={reset} className="w-full">
            {t("segment.skipGrade")}
          </Button>
        </>
      )}
    </Card>
  );
}
