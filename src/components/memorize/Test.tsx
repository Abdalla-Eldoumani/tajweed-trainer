"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { inOrder } from "@/components/mushaf/MushafIndex";
import { WholeVerse } from "@/components/quran/WholeVerse";
import { Button } from "@/components/ui/Button";
import { Sentence } from "@/components/ui/Sentence";
import { useMemorization } from "@/hooks/useMemorization";
import { useProgress } from "@/hooks/useProgress";
import { useSmall } from "@/hooks/useSmall";
import { useCount } from "@/lib/count";
import { isInked } from "@/lib/glyphs";
import { useTranslation } from "@/lib/i18n";
import { logExamResult } from "@/lib/storage";
import { toArabicIndic } from "@/lib/utils";
import { Actions, BigVerse, Exercise, VersePlace } from "./Exercise";
import { useParts } from "./useParts";

/** Against the clock: which verse it is, whether somebody knew it, and only then the verse. It changes nothing about what's due. */
export function Test() {
  const { t, isAr } = useTranslation();
  const count = useCount();
  const small = useSmall();
  const { memorized } = useMemorization();
  const { progress } = useProgress();
  const first = useMemo(() => Number(inOrder([...memorized])[0]?.split(":")[0] ?? 1), [memorized]);
  const { scope, verses, parts, name } = useParts(first);
  const own = useMemo(() => verses.filter((key) => memorized.has(key)), [verses, memorized]);

  // Taken once at the start, so that nothing changes the test while it runs.
  const [asked, setAsked] = useState<string[] | null>(null);
  const [at, setAt] = useState(0);
  const [missed, setMissed] = useState<string[]>([]);
  const [said, setSaid] = useState<boolean | null>(null);
  const [seconds, setSeconds] = useState(0);
  const started = useRef(0);
  const next = useRef<HTMLButtonElement>(null);
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  const running = asked !== null && at < asked.length;
  useEffect(() => {
    if (!running) return;
    const tick = setInterval(() => setSeconds(Math.round((Date.now() - started.current) / 1000)), 1000);
    return () => clearInterval(tick);
  }, [running]);

  const begin = () => {
    started.current = Date.now();
    setAsked(own);
    setAt(0);
    setMissed([]);
    setSaid(null);
    setSeconds(0);
  };
  const say = (knew: boolean) => {
    if (!asked || said !== null) return;
    setSaid(knew);
    if (!knew) setMissed([...missed, asked[at]]);
  };
  const goOn = () => {
    if (!asked) return;
    setSaid(null);
    setAt(at + 1);
    window.scrollTo(0, 0);
    if (at + 1 === asked.length) logExamResult({ scope: name, percent: Math.round((100 * (asked.length - missed.length)) / asked.length), total: asked.length });
  };

  const keyed = useRef(say);
  useEffect(() => {
    keyed.current = say;
  });
  useEffect(() => {
    if (!running) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector("dialog[open]")) return;
      if (event.key === "1" || event.key === "2") keyed.current(event.key === "1");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [running]);
  useEffect(() => {
    if (said !== null) next.current?.focus({ preventScroll: true });
  }, [said]);

  const earlier = (progress.examLog ?? []).slice(0, 8);
  const dayName = (day: string) => new Date(`${day}T00:00:00`).toLocaleDateString(isAr ? "ar-EG" : "en-GB", { day: "numeric", month: "long" });

  if (asked && running) {
    const key = asked[at];
    return (
      <Exercise id="test" at={t("practice.questionOf").replace("{current}", num(at + 1)).replace("{total}", num(asked.length))}>
        <p className="mt-1 text-end tabular-nums" role="timer">
          {isAr ? toArabicIndic(time) : time}
        </p>
        <VersePlace verseKey={key} silent={said === null} />
        <BigVerse key={key} verseKey={key} covered={said === null ? 0 : undefined} />
        <Actions>
          {said === null ? (
            <>
              <h2 className="w-full text-center text-h3 font-bold sm:mb-1">{t("heart.didYou")}</h2>
              <Button size="lg" variant="outline" className="min-w-28" aria-keyshortcuts="1" onClick={() => say(true)}>
                {t("heart.knewIt")}
              </Button>
              <Button size="lg" variant="outline" className="min-w-28" aria-keyshortcuts="2" onClick={() => say(false)}>
                {t("heart.didnt")}
              </Button>
            </>
          ) : (
            <Button ref={next} size="lg" onClick={goOn}>
              {t(at + 1 < asked.length ? "heart.testNext" : "heart.testEnd")}
            </Button>
          )}
        </Actions>
        <Button variant="ghost" className="mt-10" onClick={() => setAsked(null)}>
          {t("heart.stopTest")}
        </Button>
      </Exercise>
    );
  }

  return (
    <Exercise id="test">
      {asked && (
        <div role="status" className="mb-12 mt-6">
          <p className="text-h2 font-bold">
            {(missed.length === 0 ? t("heart.testAll") : t("heart.testScore").replace("{n}", num(asked.length - missed.length)))
              .replace("{verses}", count("verse", asked.length, true))
              .replace("{time}", isAr ? toArabicIndic(time) : time)}
          </p>
          {missed.length > 0 && (
            <>
              <h2 className="mb-4 mt-10 text-h3 font-bold">{t("heart.testMissed")}</h2>
              <ul>
                {missed.map((key) => (
                  <li key={key} className="border-t border-line py-6">
                    <WholeVerse verseKey={key} min={small ? 30 : 34} max={52} notes={isInked} />
                    <VersePlace verseKey={key} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
      <p className="mt-3 leading-loose">
        <Sentence text={t(`heart.testOn.${scope}`)} parts={parts} />
      </p>
      <p className="mt-2 text-soft" aria-live="polite">
        {own.length > 0 ? t("heart.testCount").replace("{verses}", count("verse", own.length, true)) : t("heart.testNone")}
      </p>
      <Button size="lg" className="mt-5" onClick={begin} disabled={own.length === 0}>
        {t("practice.goOver")}
      </Button>
      {earlier.length > 0 && (
        <section className="mt-14 max-w-read">
          <h2 className="mb-3 text-h3 font-bold">{t("heart.earlier")}</h2>
          <ul className="border-b border-line">
            {earlier.map(({ scope: part, dateIso, percent, total }, i) => (
              <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-6 border-t border-line py-2">
                <span className="font-bold">{part}</span>
                <span>
                  {t("heart.partOf").replace("{n}", num(Math.round((percent * total) / 100))).replace("{verses}", count("verse", total, true))}
                  {isAr ? "، " : ", "}
                  {dayName(dateIso)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Exercise>
  );
}
