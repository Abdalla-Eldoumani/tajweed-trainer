"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { PlayerError } from "@/components/ui/PlayerError";
import { Button } from "@/components/ui/Button";
import { Check } from "@/components/ui/Check";
import { CloseIcon, FormerIcon, LatterIcon, PauseIcon, PlayIcon } from "@/components/ui/icons";
import { Pick, Sentence } from "@/components/ui/Sentence";
import { Sheet } from "@/components/ui/Sheet";
import { StandIn } from "@/components/ui/StandIn";
import { usePlayer } from "@/hooks/usePlayer";
import { useCount } from "@/lib/count";
import { useTranslation } from "@/lib/i18n";
import { ayahCountForSurah, pageForVerse } from "@/lib/navigation";
import { getBundledChaptersIndex } from "@/lib/quran-api";
import { getRecitation, reciterName } from "@/lib/reciters";
import { surahName, toArabicIndic } from "@/lib/utils";

const SPEEDS = [0.5, 0.75, 1, 1.25] as const;
const TIMES = [1, 2, 3, 5, 10] as const;
const MINUTES = [5, 10, 15, 30] as const;

function clock(seconds: number): string {
  const whole = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** The recitation that's on, along the bottom of every page. */
export function PlayerBar() {
  const { t, isAr } = useTranslation();
  const status = usePlayer((s) => s.status);
  const verse = usePlayer((s) => s.queue[s.index] ?? null);
  const hasNext = usePlayer((s) => s.index < s.queue.length - 1);
  const hasPrev = usePlayer((s) => s.index > 0);
  const reciter = usePlayer((s) => s.reciter);
  const voice = usePlayer((s) => s.voice);
  const error = usePlayer((s) => s.error);
  const [more, setMore] = useState(false);
  // The player only knows when to stop, not what was asked for.
  const [stop, setStop] = useState("never");
  // Hidden while the sound goes on, until something else is played.
  const [hidden, setHidden] = useState(false);
  const first = usePlayer((s) => (s.queue[0] ? `${s.queue[0].surah}:${s.queue[0].ayah}` : null));
  useEffect(() => setHidden(false), [first]);

  const shown = !hidden && verse !== null && status !== "idle";
  // The page leaves room for it, so it never lies over the last lines.
  useEffect(() => {
    document.documentElement.toggleAttribute("data-player", shown);
    return () => document.documentElement.removeAttribute("data-player");
  }, [shown]);

  if (!shown) return null;
  const surah = getBundledChaptersIndex()[verse.surah - 1];
  const key = `${verse.surah}:${verse.ayah}`;
  const playing = status === "playing" || status === "loading";
  const player = usePlayer.getState;

  return (
    <section aria-label={t("player.name")} className="player print:hidden">
      <Line />
      <div className="mx-auto flex h-14 max-w-page items-center gap-x-1 px-2 sm:gap-x-2 sm:px-6">
        <button type="button" className="grid size-11 shrink-0 place-items-center" onClick={() => player().toggle()} aria-label={t(playing ? "player.pause" : "player.play")}>
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        <button type="button" className="grid size-11 shrink-0 place-items-center disabled:opacity-40" disabled={!hasPrev} onClick={() => player().prev()} aria-label={t("player.previous")}>
          <FormerIcon />
        </button>
        <button type="button" className="grid size-11 shrink-0 place-items-center disabled:opacity-40" disabled={!hasNext} onClick={() => player().next()} aria-label={t("player.next")}>
          <LatterIcon />
        </button>
        <p className="min-w-0 flex-1 truncate ps-1 sm:ps-3">
          <Link href={`/mushaf/page/${pageForVerse(verse.surah, verse.ayah)}?v=${key}`} className="link">
            {surahName(surah, isAr)} {isAr ? toArabicIndic(key) : key}
          </Link>
          <span className="hidden text-soft sm:inline">
            {isAr ? "، " : ", "}
            {reciterName(getRecitation(voice)!, isAr)}
          </span>
        </p>
        <Clock />
        <Button variant="ghost" className="px-2 sm:px-3" onClick={() => setMore(true)}>
          {t("mushaf.more")}
        </Button>
        <button type="button" className="grid size-11 shrink-0 place-items-center" onClick={() => player().stop()} aria-label={t("player.close")} title={t("player.close")}>
          <CloseIcon />
        </button>
      </div>
      {voice !== reciter && !error && (
        <StandIn reciter={reciter} voice={voice} className="mx-auto max-w-page px-4 pb-3 text-small sm:px-8" />
      )}
      {error && (
        <div className="mx-auto max-w-page px-4 pb-3 text-small sm:px-8">
          <PlayerError error={error} />
        </div>
      )}
      <Sheet open={more} onClose={() => setMore(false)} title={t("player.studyOptions")}>
        <Choices stop={stop} onStop={setStop} onHide={() => setHidden(true)} />
      </Sheet>
    </section>
  );
}

const useTime = () => {
  const at = usePlayer((s) => s.currentTime);
  const length = usePlayer((s) => s.duration);
  return { at: length > 0 ? Math.min(at, length) : 0, length };
};

/** How far the verse is, on the bar's upper edge. */
function Line() {
  const { t } = useTranslation();
  const { at, length } = useTime();
  return (
    <div className="player-line" style={{ "--at": `${length > 0 ? (at / length) * 100 : 0}%` } as CSSProperties}>
      <i />
      <input
        type="range"
        min={0}
        max={length || 1}
        step={0.1}
        value={at}
        onChange={(event) => usePlayer.getState().seek(Number(event.target.value))}
        aria-label={t("player.seek")}
        aria-valuetext={clock(at)}
      />
    </div>
  );
}

function Clock() {
  const { isAr } = useTranslation();
  const { at, length } = useTime();
  const say = (seconds: number) => (isAr ? toArabicIndic(clock(seconds)) : clock(seconds));
  return (
    <p className="hidden shrink-0 text-small tabular-nums text-soft sm:block" dir="ltr">
      {say(at)} / {say(length)}
    </p>
  );
}

/** Speed, repeating and stopping by itself, each said in a sentence. */
function Choices({ stop, onStop, onHide }: { stop: string; onStop: (stop: string) => void; onHide: () => void }) {
  const { t, isAr } = useTranslation();
  const count = useCount();
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const verse = usePlayer((s) => s.queue[s.index] ?? null);
  const verses = usePlayer((s) => s.queue.length);
  const mode = usePlayer((s) => s.mode);
  const speed = usePlayer((s) => s.speed);
  const repeatOne = usePlayer((s) => s.repeatOne);
  const range = usePlayer((s) => s.repeatRange);
  const endOfSurah = usePlayer((s) => s.sleepEndOfSurah);
  const sleeping = usePlayer((s) => s.sleepDeadline !== null);
  const player = usePlayer.getState;

  const [from, setFrom] = useState(verse?.ayah ?? 1);
  const [to, setTo] = useState(verse?.ayah ?? 1);
  const [times, setTimes] = useState(2);

  const upTo = (n: number, start = 1) => Array.from({ length: Math.max(0, n - start + 1) }, (_, i) => ({ value: start + i, label: num(start + i) }));
  const often = TIMES.map((value) => ({ value: value as number, label: t(`read.times.${value}`) }));
  const stops = [
    { value: "never", label: t("player.stop.never") },
    ...MINUTES.map((n) => ({ value: String(n), label: t("player.stop.minutes").replace("{minutes}", count("minute", n, true)) })),
    { value: "surah", label: t("player.stop.surah") },
  ];
  const stopAt = (value: string) => {
    onStop(value);
    player().setSleepEndOfSurah(value === "surah");
    player().setSleepTimer(Number(value) || null);
  };
  if (!verse) return null;

  return (
    <div className="space-y-3 leading-loose">
      <p>
        <Sentence
          text={t("player.atSpeed")}
          parts={{
            speed: <Pick label={t("player.speed")} value={speed} options={SPEEDS.map((value) => ({ value: value as number, label: t(`read.speed.${value}`) }))} onChange={(value) => player().setSpeed(value)} />,
          }}
        />
      </p>
      <p>
        <Sentence
          text={t("player.eachVerse")}
          parts={{ times: <Pick label={t("player.repeatVerse")} value={repeatOne > 1 ? repeatOne : 1} options={often} onChange={(value) => player().setRepeatOne(value > 1 ? value : 0)} /> }}
        />
      </p>
      <p>
        <Sentence
          text={t("player.stopAt")}
          parts={{ when: <Pick label={t("player.sleep")} value={endOfSurah || sleeping ? stop : "never"} options={stops} onChange={stopAt} /> }}
        />
      </p>
      <Check checked={mode === "continuous"} onChange={(on) => player().setMode(on ? "continuous" : "single", ayahCountForSurah(verse.surah))}>
        {t("player.goOn")}
      </Check>
      {mode === "continuous" && verses > 1 && (
        <>
          <p>
            <Sentence
              text={t("player.repeatRange")}
              parts={{
                from: <Pick label={t("player.rangeFrom")} value={from} options={upTo(verses)} onChange={(n) => (setFrom(n), setTo(Math.max(n, to)))} />,
                to: <Pick label={t("player.rangeTo")} value={to} options={upTo(verses, from)} onChange={setTo} />,
                times: <Pick label={t("player.repeatEach")} value={times} options={often.slice(1)} onChange={setTimes} />,
              }}
            />
          </p>
          <Button variant="outline" onClick={() => (range ? player().clearRepeat() : player().setRepeatRange(from, to, times))}>
            {t(range ? "read.stopRepeating" : "read.repeat")}
          </Button>
        </>
      )}
      <p className="border-t border-line pt-3">
        <Button variant="ghost" onClick={onHide}>
          {t("player.hide")}
        </Button>
      </p>
    </div>
  );
}
