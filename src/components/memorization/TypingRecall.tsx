"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { TajweedText } from "@/components/ui/TajweedText";
import { ArabicText } from "@/components/ui/ArabicText";
import { useMemorization } from "@/hooks/useMemorization";
import { useMemorizationReviews } from "@/hooks/useMemorizationReviews";
import { useSettings } from "@/hooks/useSettings";
import { usePlayer } from "@/hooks/usePlayer";
import { useTranslation } from "@/lib/i18n";
import { getVerseSnapshotByKey } from "@/lib/verse-snapshots";
import { getTajweedSurah, getBundledChaptersIndex, getWordsForChapter } from "@/lib/quran-api";
import { resolveRevisionReciter } from "@/lib/revision-reciter";
import { wordsMatch } from "@/lib/word-compare";
import { toArabicIndic, cn } from "@/lib/utils";
import { WordWindow } from "./WordWindow";
import type { RecallGrade, VerseWord } from "@/lib/types";

const SURAHS = getBundledChaptersIndex();
const SURAH_BY_NUMBER = new Map(SURAHS.map((s) => [s.number, s]));

const VERSE_BOX =
  "rounded-xl border border-gold-light/30 bg-bg-subtle/30 p-4 text-center dark:border-gold-dark/20 dark:bg-bg-subtle-dark/30";

const SELECT_CLASS =
  "w-full text-small bg-bg-card dark:bg-bg-card-dark border border-gold-light/40 dark:border-gold-dark/30 rounded-lg px-2 py-2 min-h-[44px]";

const INPUT_CLASS =
  "w-full font-arabic text-arabic-md bg-bg-card dark:bg-bg-card-dark border border-gold-light/40 dark:border-gold-dark/30 rounded-lg px-3 py-2 min-h-[52px] text-center";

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
}

type Phase = "picker" | "loading" | "error" | "typing" | "grade";
type Feedback = "none" | "wrong" | "correct";

// Pick a memorized verse and type it back one word after another, then grade the whole verse.
// Nothing typed is ever saved.
export function TypingRecall() {
  const { t, isAr } = useTranslation();
  const { memorized, mounted } = useMemorization();
  const { recordReview, preview } = useMemorizationReviews();
  const { settings } = useSettings();

  const [selectedKey, setSelectedKey] = useState("");
  const [phase, setPhase] = useState<Phase>("picker");
  const [session, setSession] = useState<DrillSession | null>(null);
  const [wordIndex, setWordIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [feedback, setFeedback] = useState<Feedback>("none");
  const [mistakeCount, setMistakeCount] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const continueRef = useRef<HTMLButtonElement | null>(null);
  const nextWordRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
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

  const reset = useCallback(() => {
    loadSeq.current += 1;
    setPhase("picker");
    setSession(null);
    setWordIndex(0);
    setTyped("");
    setFeedback("none");
    setMistakeCount(0);
    setRevealed(false);
  }, []);

  const start = useCallback(async () => {
    const key = effectiveKey;
    if (!key) return;
    const seq = ++loadSeq.current;
    const [surah, ayah] = key.split(":").map(Number);
    setSession(null);
    setWordIndex(0);
    setTyped("");
    setFeedback("none");
    setMistakeCount(0);
    setRevealed(false);
    setPhase("loading");
    try {
      const snapshot = getVerseSnapshotByKey(key);
      const [wordsByKey, tajweedHtml] = await Promise.all([
        getWordsForChapter(surah),
        snapshot
          ? Promise.resolve(snapshot.tajweedHtml)
          : getTajweedSurah(surah).then(
              (verses) => verses.find((v) => v.verseKey === key)?.tajweedHtml ?? null,
            ),
      ]);
      if (seq !== loadSeq.current) return;
      const realWords = wordsByKey[key] ?? [];
      const realWordCount = realWords.length;
      if (!tajweedHtml || realWordCount === 0) {
        setPhase("error");
        return;
      }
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
      });
      setPhase("typing");
    } catch {
      if (seq === loadSeq.current) setPhase("error");
    }
  }, [effectiveKey, verseMeta]);

  const revisionReciter = resolveRevisionReciter(settings);

  const playVerse = useCallback(() => {
    if (!session) return;
    usePlayer.getState().playVerse(session.surah, session.ayah, {
      reciter: revisionReciter,
      speed: settings.playbackSpeed,
      surahName: session.surahLabel || null,
    });
  }, [session, revisionReciter, settings.playbackSpeed]);

  const advanceWord = useCallback(() => {
    if (!session) return;
    const next = wordIndex + 1;
    setTyped("");
    setFeedback("none");
    setRevealed(false);
    if (next >= session.realWordCount) setPhase("grade");
    else setWordIndex(next);
  }, [session, wordIndex]);

  const check = useCallback(() => {
    if (!session) return;
    // Pressing Enter on an empty box isn't a mistake.
    if (!typed.trim()) return;
    const target = session.realWords[wordIndex]?.textUthmani ?? "";
    const ok = wordsMatch(typed, target, {
      diacriticInsensitive: settings.diacriticInsensitive ?? false,
    });
    if (ok) {
      // advanceWord clears the feedback, so set it after. Screen readers announce it.
      advanceWord();
      setFeedback("correct");
    } else {
      setFeedback("wrong");
      setMistakeCount((c) => c + 1);
    }
  }, [session, wordIndex, typed, settings.diacriticInsensitive, advanceWord]);

  const revealWord = useCallback(() => {
    setFeedback("none");
    setRevealed(true);
    setMistakeCount((c) => c + 1);
  }, []);

  const retry = useCallback(() => {
    setTyped("");
    setFeedback("none");
  }, []);

  const submitGrade = useCallback(
    (g: RecallGrade) => {
      if (!session) return;
      recordReview(session.verseKey, g);
      reset();
    },
    [session, recordReview, reset],
  );

  // Keep the focus on whatever comes next: the box, the Next button, then the grades.
  useEffect(() => {
    if (phase === "typing") {
      if (revealed) nextWordRef.current?.focus();
      else inputRef.current?.focus();
    } else if (phase === "grade") {
      continueRef.current?.focus();
    }
  }, [phase, revealed, wordIndex, feedback]);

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
          <h3 className="font-heading text-lg font-semibold">{t("typing.title")}</h3>
          <p className="text-sm text-text-muted">{t("typing.description")}</p>
        </div>
        {memorizedList.length === 0 ? (
          <p className="text-center text-sm text-text-muted">{t("typing.empty")}</p>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="typing-verse" className="block text-sm font-medium">
                {t("typing.pickVerse")}
              </label>
              <select
                id="typing-verse"
                value={effectiveKey}
                onChange={(e) => setSelectedKey(e.target.value)}
                aria-label={t("typing.pickVerse")}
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
            <div className="text-center">
              <Button onClick={start} size="lg">
                {t("typing.startDrill")}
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

  const intervals = preview(session.verseKey);
  // After a mistake the focus lands on Hard, so an honest grade is one key away.
  const focusGrade: RecallGrade = mistakeCount > 0 ? "hard" : "good";
  const gradeButtons: {
    grade: RecallGrade;
    labelKey: string;
    variant: "primary" | "outline";
    className: string;
  }[] = [
    {
      grade: "again",
      labelKey: "memorize.gradeAgain",
      variant: "primary",
      className:
        "bg-accent text-white hover:bg-accent/90 dark:bg-accent dark:text-white dark:hover:bg-accent/90",
    },
    { grade: "hard", labelKey: "memorize.gradeHard", variant: "outline", className: "" },
    { grade: "good", labelKey: "memorize.gradeGood", variant: "primary", className: "" },
    {
      grade: "easy",
      labelKey: "memorize.gradeEasy",
      variant: "primary",
      className: "bg-gold text-ink hover:bg-gold-deep",
    },
  ];

  return (
    <Card ref={rootRef} role="region" aria-label={t("typing.title")} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-heading font-semibold">
          {session.surahLabel} <span className="font-mono text-xs text-text-muted">{session.refLabel}</span>
        </span>
        <Button variant="ghost" size="sm" onClick={playVerse} aria-label={t("player.playVerse")}>
          {t("player.playVerse")}
        </Button>
      </div>

      {phase === "typing" && (
        <>
          <ProgressBar value={wordIndex + 1} max={session.realWordCount} showLabel />
          <p className="text-center text-sm font-heading font-semibold">
            {t("typing.progress").replace("{n}", num(wordIndex + 1)).replace("{total}", num(session.realWordCount))}
          </p>
          <WordWindow
            tajweedHtml={session.tajweedHtml}
            words={session.realWords}
            start={0}
            end={wordIndex - 1}
          />

          {!revealed ? (
            <>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  check();
                }}
                className="space-y-2"
              >
                <input
                  ref={inputRef}
                  type="text"
                  dir="rtl"
                  lang="ar"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  value={typed}
                  onChange={(e) => {
                    setTyped(e.target.value);
                    if (feedback !== "none") setFeedback("none");
                  }}
                  aria-label={t("typing.inputLabel")}
                  placeholder={t("typing.prompt")}
                  className={INPUT_CLASS}
                />
                <Button type="submit" size="lg" className="w-full">
                  {t("typing.submit")}
                </Button>
              </form>
              <div aria-live="polite" className="min-h-[1.5rem] text-center">
                {feedback === "wrong" && (
                  <p className="text-sm font-medium text-accent">{t("typing.wrong")}</p>
                )}
                {feedback === "correct" && (
                  <p className="text-sm font-medium text-primary">{t("typing.correct")}</p>
                )}
              </div>
              {feedback === "wrong" && (
                <div className="flex flex-wrap justify-center gap-2">
                  <Button variant="outline" size="sm" onClick={retry}>
                    {t("typing.retry")}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={revealWord}>
                    {t("typing.revealWord")}
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-3 text-center">
              <div className={VERSE_BOX}>
                <ArabicText text={session.realWords[wordIndex].textUthmani} quran size="lg" className="block" />
              </div>
              <Button ref={nextWordRef} onClick={advanceWord} size="lg" className="w-full">
                {t("common.next")}
              </Button>
            </div>
          )}
        </>
      )}

      {phase === "grade" && (
        <>
          <WordWindow
            tajweedHtml={session.tajweedHtml}
            words={session.realWords}
            start={0}
            end={session.realWordCount - 1}
          />
          <p className="text-center text-sm font-heading font-semibold">{t("typing.gradePrompt")}</p>
          {mistakeCount > 0 && (
            <p className="text-center text-xs text-text-muted">{t("typing.mistakesNote")}</p>
          )}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {gradeButtons.map(({ grade: g, labelKey, variant, className }) => {
              const label = t(labelKey);
              const intervalText = t("memorize.gradeIntervalDays").replace("{n}", num(intervals[g]));
              return (
                <Button
                  key={g}
                  ref={g === focusGrade ? continueRef : undefined}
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
            {t("typing.skipGrade")}
          </Button>
        </>
      )}
    </Card>
  );
}
