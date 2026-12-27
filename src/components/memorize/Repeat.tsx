"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Pick, Sentence } from "@/components/ui/Sentence";
import { usePlayer } from "@/hooks/usePlayer";
import { useProgress } from "@/hooks/useProgress";
import { useSettings } from "@/hooks/useSettings";
import { useCount } from "@/lib/count";
import { useTranslation } from "@/lib/i18n";
import { resolveRevisionReciter } from "@/lib/revision-reciter";
import { logTikrarReps } from "@/lib/storage";
import { surahName, toArabicIndic } from "@/lib/utils";
import surahIndex from "@/data/content/surah-index.json";
import type { SurahHeader } from "@/lib/types";
import { Actions, BigVerse, Exercise, KnowIt } from "./Exercise";
import { useVersePick } from "./useVersePick";

const SURAHS = surahIndex as SurahHeader[];
const MOST = 20;

/** The same verse again and again. Every time counts, whether it was heard here or said without the sound. */
export function Repeat() {
  const { t, isAr } = useTranslation();
  const count = useCount();
  const { settings } = useSettings();
  const { progress } = useProgress();
  const { verseKey, parts } = useVersePick(true);
  const [chosen, setTimes] = useState<number | null>(null);
  const times = chosen ?? Math.min(MOST, Math.max(1, settings.tikrarTarget ?? 5));
  const [done, setDone] = useState({ verseKey, times: 0 });
  const now = done.verseKey === verseKey ? done.times : 0;
  const inAll = progress.tikrarLog?.[verseKey ?? ""]?.reps ?? 0;

  const add = (key: string, n: number) => {
    logTikrarReps(key, n);
    setDone((before) => ({ verseKey: key, times: (before.verseKey === key ? before.times : 0) + n }));
  };

  // The player says how often it went back to the beginning, and then once that it's finished.
  const heard = useRef<{ key: string; loops: number; ends: number } | null>(null);
  const loops = usePlayer((s) => s.repeatsDone);
  const ends = usePlayer((s) => s.repeatOneCompletions);
  useEffect(() => {
    const before = heard.current;
    if (!before) return;
    const playing = usePlayer.getState().current();
    if (`${playing?.surah}:${playing?.ayah}` !== before.key) {
      heard.current = null;
      return;
    }
    const more = Math.max(0, loops - before.loops) + (ends - before.ends);
    before.loops = loops;
    before.ends = ends;
    if (more > 0) add(before.key, more);
  }, [loops, ends]);

  const stop = () => {
    if (!heard.current) return;
    heard.current = null;
    usePlayer.getState().setRepeatOne(0);
  };
  // Somebody who leaves doesn't want the rest of the repeats.
  useEffect(() => stop, []);
  useEffect(() => {
    if (heard.current && heard.current.key !== verseKey) stop();
  }, [verseKey]);

  const play = () => {
    if (!verseKey) return;
    const [surah, ayah] = verseKey.split(":").map(Number);
    const player = usePlayer.getState();
    player.playVerse(surah, ayah, { reciter: resolveRevisionReciter(settings), speed: settings.playbackSpeed, surahName: surahName(SURAHS[surah - 1], isAr) });
    // Playing a verse sets the player back to playing it once.
    player.setRepeatOne(times);
    heard.current = { key: verseKey, loops: 0, ends: player.repeatOneCompletions };
  };

  return (
    <Exercise id="repeat" any>
      <p className="mt-3 leading-loose">
        <Sentence
          text={t("heart.repeatPick")}
          parts={{
            ...parts,
            times: (
              <Pick label={t("heart.timesLabel")} value={times} options={Array.from({ length: MOST }, (_, i) => ({ value: i + 1, label: count("time", i + 1, true) }))} onChange={setTimes} />
            ),
          }}
        />
      </p>
      {verseKey && (
        <>
          <BigVerse key={verseKey} verseKey={verseKey} />
          <div className="mb-4 text-center">
            <p role="status">
              <b className="block text-h3">{t("heart.timesDone").replace("{n}", isAr ? toArabicIndic(now) : String(now)).replace("{times}", count("time", times, true))}</b>
              {inAll > now && t("heart.timesInAll").replace("{times}", count("time", inAll, true))}
            </p>
          </div>
          <Actions>
            <Button size="lg" onClick={play}>
              {t("heart.playTimes").replace("{times}", count("time", times, true))}
            </Button>
            <Button size="lg" variant="outline" onClick={() => add(verseKey, 1)}>
              {t("heart.saidOnce")}
            </Button>
            {inAll > 0 && <KnowIt verseKey={verseKey} variant="ghost" />}
          </Actions>
        </>
      )}
    </Exercise>
  );
}
