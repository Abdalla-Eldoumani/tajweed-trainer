"use client";

import { useEffect, useRef, useState } from "react";
import { WholeVerse } from "@/components/quran/WholeVerse";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Check } from "@/components/ui/Check";
import { useMemorization } from "@/hooks/useMemorization";
import { dueToday } from "@/hooks/useMemorizationReviews";
import { usePlayer } from "@/hooks/usePlayer";
import { useSessionPeeks } from "@/hooks/useSessionPeeks";
import { useSettings } from "@/hooks/useSettings";
import { useSmall } from "@/hooks/useSmall";
import { useVerse } from "@/hooks/useVerse";
import { useCount } from "@/lib/count";
import { isInked } from "@/lib/glyphs";
import { useTranslation } from "@/lib/i18n";
import { peekRemaining, wasPeeked } from "@/lib/peek-budget";
import { resolveRevisionReciter } from "@/lib/revision-reciter";
import { getSessionPeeks, resetSessionPeeks } from "@/lib/storage";
import { toArabicIndic } from "@/lib/utils";
import { Actions, BigVerse, Exercise, VersePlace } from "./Exercise";
import { Grades } from "./Grades";

const versesOf = (keys: string[]) =>
  keys.map((key) => {
    const [surah, ayah] = key.split(":").map(Number);
    return { surah, ayah };
  });

/** Every verse that's due today: its first word to start from, then the whole verse, then how it went. */
export function Revise() {
  const { t, isAr } = useTranslation();
  const count = useCount();
  const small = useSmall();
  const { settings } = useSettings();
  const { memorized, mounted } = useMemorization();
  const { peeks, record } = useSessionPeeks();

  // Taken once, so that a grade doesn't change the list while it's being gone through.
  const [queue, setQueue] = useState(dueToday);
  const [next, setNext] = useState(0);
  const [shown, setShown] = useState(false);
  const [given, setGiven] = useState(0);
  const [byEar, setByEar] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const [forgotten, setForgotten] = useState<string[]>([]);
  const look = useRef<HTMLButtonElement>(null);
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));

  // A verse that was taken off the list in another tab is passed over.
  const at = queue.findIndex((key, i) => i >= next && (!mounted || memorized.has(key)));
  const key = at === -1 ? null : queue[at];
  const over = queue.length > 0 && key === null;

  const { verse } = useVerse(key);
  const total = verse ? verse.words.length - 1 : null;
  // The first word is there to start from, except in a verse of one word.
  const covered = (byEar || total === 1 ? 0 : 1) + given;
  const hintsLeft = peekRemaining(peeks, settings.peekBudget ?? 3);
  const hinted = key !== null && wasPeeked(peeks, key);

  const reciter = resolveRevisionReciter(settings);
  const playing = { reciter, speed: settings.playbackSpeed, surahName: null };

  useEffect(() => {
    if (key && !shown) look.current?.focus({ preventScroll: true });
  }, [key, shown]);

  useEffect(() => {
    if (!byEar || !key || shown) return;
    const [{ surah, ayah }] = versesOf([key]);
    usePlayer.getState().playVerse(surah, ayah, playing);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only for a verse that comes up
  }, [byEar, key]);

  // The hints are for one round, and only its end gives them back. A reload doesn't.
  useEffect(() => {
    if (over && Object.keys(getSessionPeeks()).length > 0) resetSessionPeeks();
  }, [over]);

  const begin = (keys: string[]) => {
    setQueue(keys);
    setNext(0);
    setShown(false);
    setGiven(0);
    setReviewed(0);
    setForgotten([]);
  };

  if (queue.length === 0) {
    return (
      <Exercise id="revise">
        <p className="mt-4">{t("heart.nothingDue")}</p>
      </Exercise>
    );
  }

  if (key === null) {
    return (
      <Exercise id="revise">
        <div role="status" className="mt-6">
          <p className="text-h2 font-bold">{t("heart.reviewed").replace("{verses}", count("verse", reviewed, true))}</p>
          {forgotten.length > 0 ? (
            <Button size="lg" className="mt-6" onClick={() => begin(forgotten)}>
              {t("heart.forgottenAgain")}
            </Button>
          ) : (
            <ButtonLink href="/memorize" size="lg" className="mt-6">
              {t("heart.back")}
            </ButtonLink>
          )}
        </div>
        {forgotten.length > 0 && (
          <section className="mt-14">
            <h2 className="mb-5 text-h2 font-bold">{t("heart.forgotten")}</h2>
            <ul>
              {forgotten.map((own) => (
                <li key={own} className="border-t border-line py-6">
                  <WholeVerse verseKey={own} min={small ? 30 : 34} max={52} notes={isInked} />
                  <VersePlace verseKey={own} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </Exercise>
    );
  }

  return (
    <Exercise id="revise" at={t("practice.questionOf").replace("{current}", num(at + 1)).replace("{total}", num(queue.length))}>
      <div className="mt-4 sm:mt-6">
        <VersePlace verseKey={key} />
      </div>
      <BigVerse key={key} verseKey={key} covered={shown ? undefined : covered} />
      {shown ? (
        <Grades
          verseKey={key}
          hinted={hinted}
          onGrade={(grade) => {
            setReviewed(reviewed + 1);
            if (grade === "again") setForgotten([...forgotten, key]);
            setNext(at + 1);
            setShown(false);
            setGiven(0);
            window.scrollTo(0, 0);
          }}
        />
      ) : (
        <>
          <p className="mb-4 text-center">{t("heart.reciteFirst")}</p>
          <Actions>
            <Button ref={look} size="lg" onClick={() => setShown(true)}>
              {t("heart.look")}
            </Button>
            <Button
              variant="outline"
              size="lg"
              disabled={total === null || (hintsLeft === 0 && !hinted)}
              onClick={() => {
                if (!hinted) record(key);
                if (covered + 1 >= total!) setShown(true);
                else setGiven(given + 1);
              }}
            >
              {t("heart.hintWord")}
            </Button>
          </Actions>
          <p className="mt-3 text-center text-small text-soft">{hintsLeft === 0 ? t("heart.hints.none") : hintsLeft === 1 ? t("heart.hints.one") : t("heart.hints").replace("{n}", num(hintsLeft))}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-10 gap-y-1 border-t border-line pt-4">
            <Check checked={byEar} onChange={setByEar}>
              {t("heart.earFirst")}
            </Check>
            <Button variant="ghost" onClick={() => usePlayer.getState().playSet(versesOf(queue.slice(at)), playing)}>
              {t("heart.playRest")}
            </Button>
          </div>
        </>
      )}
    </Exercise>
  );
}
