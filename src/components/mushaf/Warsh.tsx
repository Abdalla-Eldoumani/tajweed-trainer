"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { PauseIcon, PlayIcon } from "@/components/ui/icons";
import { Pick, Sentence } from "@/components/ui/Sentence";
import { Sheet } from "@/components/ui/Sheet";
import { usePlayer } from "@/hooks/usePlayer";
import { useTranslation } from "@/lib/i18n";
import { toSafeAudioUrl } from "@/lib/media-url";
import { getYounesSurahUrl } from "@/lib/mp3quran-url";
import { getWarshDisclaimerAck, setWarshDisclaimerAck } from "@/lib/storage";
import { surahName, toArabicIndic } from "@/lib/utils";
import type { SurahHeader } from "@/lib/types";

/**
 * Whole surahs in another narration. It has its own <audio> and keeps away from the player, because the words
 * on the page, their colours and the lessons are all for Hafs.
 */
export function Warsh({ surahs }: { surahs: SurahHeader[] }) {
  const { t, isAr } = useTranslation();
  const audio = useRef<HTMLAudioElement>(null);
  const [surah, setSurah] = useState(1);
  const [state, setState] = useState<"still" | "loading" | "playing" | "missing">("still");
  const [asking, setAsking] = useState(false);
  const name = surahName(surahs[surah - 1], isAr);

  // One recitation at a time.
  const other = usePlayer((s) => s.status === "playing");
  useEffect(() => {
    if (other) audio.current?.pause();
  }, [other]);

  const play = () => {
    const el = audio.current;
    const url = toSafeAudioUrl(getYounesSurahUrl(surah), "");
    if (!el || !url) return;
    usePlayer.getState().pause();
    setState("loading");
    if (el.src !== url) el.src = url;
    // A surah he hasn't recorded fails here, and in onError.
    el.play().catch(() => {});
  };
  const press = () => {
    if (state === "playing") audio.current?.pause();
    else if (getWarshDisclaimerAck()) play();
    else setAsking(true);
  };

  return (
    <section className="space-y-3">
      <h2 className="text-h3 font-bold">{t("warsh.title")}</h2>
      <p>{t("warsh.about")}</p>
      <p>
        <Sentence
          text={t("warsh.listenTo")}
          parts={{
            surah: (
              <Pick
                label={t("warsh.surahSelectLabel")}
                value={surah}
                options={surahs.map((own) => ({ value: own.number, label: `${isAr ? toArabicIndic(own.number) : own.number}. ${surahName(own, isAr)}` }))}
                onChange={(next) => {
                  audio.current?.pause();
                  setState("still");
                  setSurah(next);
                }}
              />
            ),
          }}
        />
      </p>
      <Button variant="outline" onClick={press} disabled={state === "loading"}>
        {state === "playing" ? <PauseIcon /> : <PlayIcon />}
        {state === "playing" ? t("player.pause") : t("warsh.playSurah").replace("{surah}", name)}
      </Button>
      {state === "missing" && <p role="status">{t("warsh.notAvailable")}</p>}
      <audio
        ref={audio}
        preload="none"
        onPlaying={() => setState("playing")}
        onPause={() => setState("still")}
        onEnded={() => setState("still")}
        onError={() => setState("missing")}
      />

      <Sheet open={asking} onClose={() => setAsking(false)} title={t("warsh.disclaimerTitle")}>
        <p>{t("warsh.disclaimerBody")}</p>
        <p className="mt-3">
          <a className="link" href="https://en.wikipedia.org/wiki/Warsh" target="_blank" rel="noopener noreferrer">
            {t("warsh.referenceLinkLabel")}
          </a>
        </p>
        <div className="mt-6 flex flex-wrap gap-4">
          <Button
            onClick={() => {
              setWarshDisclaimerAck(true);
              setAsking(false);
              play();
            }}
          >
            {t("warsh.acknowledge")}
          </Button>
          <Button variant="outline" onClick={() => setAsking(false)}>
            {t("warsh.cancel")}
          </Button>
        </div>
      </Sheet>
    </section>
  );
}
