"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { PlayIcon } from "@/components/ui/icons";
import { usePlayer } from "@/hooks/usePlayer";
import { useRecorder } from "@/hooks/useRecorder";
import { fetchRecording } from "@/lib/audio-api";
import { useTranslation } from "@/lib/i18n";
import type { ReciterId } from "@/lib/types";

interface RecitationCompareProps {
  surah: number;
  ayah: number;
  reciter: ReciterId;
}

/** Record yourself and listen to it next to the reciter. The recording stays in memory and goes nowhere. */
export function RecitationCompare({ surah, ayah, reciter }: RecitationCompareProps) {
  const { t } = useTranslation();
  const { supported, state, url, record, stop, reset } = useRecorder();
  const audio = useRef<HTMLAudioElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Its own element, so closing the panel stops it.
  useEffect(() => {
    const own = new Audio();
    audio.current = own;
    return () => {
      own.pause();
      own.removeAttribute("src");
    };
  }, []);

  if (!supported) return null;

  const play = (src: string | null) => {
    if (!src || !audio.current) return;
    setError(null);
    usePlayer.getState().pause();
    audio.current.src = src;
    audio.current.play().catch((reason: Error) => {
      // Another press while it loads isn't a failure.
      if (reason.name !== "AbortError") setError("audio.failed");
    });
  };
  const playReciter = async () => {
    setError(null);
    try {
      const found = await fetchRecording(surah, ayah, reciter);
      if (found) play(found.url);
      else setError("audio.unavailable");
    } catch {
      setError("audio.failed");
    }
  };
  const start = () => {
    usePlayer.getState().pause();
    audio.current?.pause();
    void record();
  };

  return (
    <section className="space-y-3">
      <h3 className="text-h3 font-bold">{t("read.recite")}</h3>
      <p className="text-soft">{t("compare.privacy")}</p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        {state === "recording" ? (
          <Button onClick={stop}>{t("compare.recording")}</Button>
        ) : (
          <Button variant="outline" onClick={state === "ready" ? () => (reset(), start()) : start}>
            {t(state === "ready" ? "compare.rerecord" : state === "denied" ? "compare.tryAgain" : "compare.record")}
          </Button>
        )}
        {state === "ready" && (
          <Button variant="ghost" onClick={() => play(url)}>
            <PlayIcon />
            {t("compare.playYours")}
          </Button>
        )}
        <Button variant="ghost" onClick={playReciter}>
          <PlayIcon />
          {t("compare.playReciter")}
        </Button>
      </div>
      {state === "denied" && <p>{t("compare.denied")}</p>}
      {error && <p role="status">{t(error)}</p>}
    </section>
  );
}
