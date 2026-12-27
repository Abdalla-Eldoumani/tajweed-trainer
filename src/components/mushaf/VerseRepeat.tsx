"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Check } from "@/components/ui/Check";
import { Pick, Sentence } from "@/components/ui/Sentence";
import { usePlayer } from "@/hooks/usePlayer";
import { useSettings } from "@/hooks/useSettings";
import { fetchSegments } from "@/lib/audio-api";
import { canAlign } from "@/lib/follow-along";
import { useTranslation } from "@/lib/i18n";
import { playPart } from "@/lib/play-part";
import { voiceFor } from "@/lib/reciters";
import { surahName, toArabicIndic } from "@/lib/utils";
import type { SurahHeader } from "@/lib/types";
import { useVerseList } from "./useVerseList";

const TIMES = [1, 2, 3, 5, 10] as const;
const GAPS = [0, 1, 2, 4] as const;
const upTo = (n: number, from = 1) => Array.from({ length: n - from + 1 }, (_, i) => from + i);

interface VerseRepeatProps {
  surah: SurahHeader;
  ayah: number;
  /** The verse's words. */
  words: readonly string[];
}

/** Playing some verses again and again, or some words of one verse, each said as a sentence with the choices in it. */
export function VerseRepeat({ surah, ayah, words }: VerseRepeatProps) {
  const { t, isAr } = useTranslation();
  const { settings } = useSettings();
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const numbers = (list: number[]) => list.map((value) => ({ value, label: num(value) }));
  const times = TIMES.map((value) => ({ value, label: t(`read.times.${value}`) }));

  const [from, setFrom] = useState(ayah);
  const [to, setTo] = useState(ayah);
  const [each, setEach] = useState<(typeof TIMES)[number]>(1);
  const [gap, setGap] = useState<(typeof GAPS)[number]>(0);
  const [again, setAgain] = useState(false);
  const opts = { reciter: settings.reciter, speed: settings.playbackSpeed, surahName: surahName(surah, isAr) };

  // Starting to play sets the player back to playing everything once, so what was chosen is told to it afterwards.
  const play = (start: () => void) => {
    const player = usePlayer.getState();
    start();
    player.setRepeatOne(each > 1 ? each : 0);
    player.setInterVersePause(gap);
    player.setLoopSelection(again);
  };

  return (
    <section className="space-y-3">
      <h3 className="text-h3 font-bold">{t("read.repeat")}</h3>
      <p className="leading-loose">
        <Sentence
          text={t("read.repeatVerses")}
          parts={{
            from: <Pick label={t("player.rangeStart")} value={from} options={numbers(upTo(surah.versesCount))} onChange={(n) => (setFrom(n), setTo(Math.max(n, to)))} />,
            to: <Pick label={t("player.rangeEnd")} value={to} options={numbers(upTo(surah.versesCount, from))} onChange={setTo} />,
            times: <Pick label={t("player.repeatEach")} value={each} options={times} onChange={setEach} />,
            gap: <Pick label={t("player.gapBetweenVerses")} value={gap} options={GAPS.map((value) => ({ value, label: t(`read.gap.${value}`) }))} onChange={setGap} />,
          }}
        />
      </p>
      <Check checked={again} onChange={setAgain}>
        {t("read.startAgain")}
      </Check>
      <Button variant="outline" onClick={() => play(() => usePlayer.getState().playRange(surah.number, from, to, opts))}>
        {t("read.playThese")}
      </Button>
      <RepeatWords surah={surah} ayah={ayah} words={words} times={times} name={opts.surahName} />
      <VerseList verseKey={`${surah.number}:${ayah}`} play={(items) => play(() => usePlayer.getState().playSet(items, opts))} />
    </section>
  );
}

interface RepeatWordsProps {
  surah: SurahHeader;
  ayah: number;
  words: readonly string[];
  times: { value: number; label: string }[];
  name: string;
}

/** Only for a reciter whose recording says when each word starts. */
function RepeatWords({ surah, ayah, words, times, name }: RepeatWordsProps) {
  const { t, isAr } = useTranslation();
  const { settings } = useSettings();
  const [timed, setTimed] = useState(false);
  const [first, setFirst] = useState(0);
  const [last, setLast] = useState(words.length - 1);
  const [count, setCount] = useState(3);
  const looping = usePlayer((s) => s.subVerseLoop !== null && s.subVerseLoop.count > 1 && s.queue[s.index]?.surah === surah.number && s.queue[s.index]?.ayah === ayah);

  useEffect(() => {
    let alive = true;
    fetchSegments(surah.number, ayah, voiceFor(surah.number, ayah, settings.reciter)).then((found) => alive && setTimed(!!found && canAlign(found.length, words.length)));
    return () => {
      alive = false;
    };
  }, [surah.number, ayah, settings.reciter, words.length]);

  if (!timed || words.length < 2) return null;
  const options = words.map((word, value) => ({ value, label: `${isAr ? toArabicIndic(value + 1) : value + 1}. ${word}` }));
  return (
    <>
      <p className="leading-loose">
        <Sentence
          text={t("read.repeatWords")}
          parts={{
            from: <Pick label={t("player.subVerseFrom")} value={first} className="font-quran font-normal" options={options} onChange={(n) => (setFirst(n), setLast(Math.max(n, last)))} />,
            to: <Pick label={t("player.subVerseTo")} value={last} className="font-quran font-normal" options={options.slice(first)} onChange={setLast} />,
            times: <Pick label={t("player.repeatVerse")} value={count} options={times.slice(1)} onChange={setCount} />,
          }}
        />
      </p>
      {looping ? (
        <Button variant="outline" onClick={() => usePlayer.getState().pause()}>
          {t("read.stopRepeating")}
        </Button>
      ) : (
        <Button variant="outline" onClick={() => void playPart({ surah: surah.number, ayah, surahName: name, first, last, words: words.length, count }, settings)}>
          {t("read.repeatThese")}
        </Button>
      )}
    </>
  );
}

/** Verses picked one by one, from anywhere in the mushaf. */
function VerseList({ verseKey, play }: { verseKey: string; play: (items: { surah: number; ayah: number }[]) => void }) {
  const { t, isAr } = useTranslation();
  const { list, toggle, clear } = useVerseList();
  const say = (key: string) => (isAr ? toArabicIndic(key) : key);

  return (
    <div className="space-y-2">
      <Check checked={list.includes(verseKey)} onChange={() => toggle(verseKey)}>
        {t("read.pick")}
      </Check>
      {list.length > 0 && (
        <>
          <p className="leading-loose">
            <Sentence
              text={t("read.picked")}
              parts={{
                verses: list.map((key, i) => (
                  <span key={key}>
                    {i > 0 && (isAr ? "، " : ", ")}
                    <button type="button" className="link" onClick={() => toggle(key)} aria-label={t("player.removeChip").replace("{ref}", say(key))} title={t("player.removeChip").replace("{ref}", say(key))}>
                      <bdi>{say(key)}</bdi>
                    </button>
                  </span>
                )),
              }}
            />
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Button
              variant="outline"
              onClick={() =>
                play(
                  list.map((key) => {
                    const [surah, ayah] = key.split(":").map(Number);
                    return { surah, ayah };
                  }),
                )
              }
            >
              {t("read.playPicked")}
            </Button>
            <Button variant="ghost" onClick={clear}>
              {t("read.clearPicked")}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
