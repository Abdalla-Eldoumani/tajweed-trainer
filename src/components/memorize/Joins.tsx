"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Pick, Sentence } from "@/components/ui/Sentence";
import { useCount } from "@/lib/count";
import { useTranslation } from "@/lib/i18n";
import { getProgress } from "@/lib/storage";
import { toArabicIndic } from "@/lib/utils";
import { juzSeamsForMemorized, pageSeamsForMemorized, verseSeamsForMemorized, type Seam } from "@/lib/verse-chaining";
import { Actions, BigVerse, Exercise, VersePlace } from "./Exercise";
import { Grades } from "./Grades";

const KINDS = { verse: verseSeamsForMemorized, page: pageSeamsForMemorized, juz: juzSeamsForMemorized };
type Kind = keyof typeof KINDS;

const TEN = 10;

/** Ten joins by chance, out of the ones where both verses are known. */
function pickJoins(kind: Kind): Seam[] {
  const known = new Set(getProgress().memorizedVerses);
  const joins = KINDS[kind](known).filter(({ head }) => known.has(head));
  for (let i = joins.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [joins[i], joins[j]] = [joins[j], joins[i]];
  }
  return joins.slice(0, TEN);
}

/** One verse is there, and the next is said by heart. That's where people get lost, and the turn of a page is the worst place. */
export function Joins() {
  const { t, isAr } = useTranslation();
  const count = useCount();
  const [kind, setKind] = useState<Kind>("verse");
  const [joins, setJoins] = useState(() => pickJoins("verse"));
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState(false);
  const look = useRef<HTMLButtonElement>(null);
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const join = joins[at];

  useEffect(() => {
    if (join && !shown) look.current?.focus({ preventScroll: true });
  }, [join, shown]);

  const begin = (what: Kind) => {
    setKind(what);
    setJoins(pickJoins(what));
    setAt(0);
    setShown(false);
  };

  return (
    <Exercise id="joins" at={join && t("practice.questionOf").replace("{current}", num(at + 1)).replace("{total}", num(joins.length))}>
      <p className="mt-3">
        <Sentence
          text={t("heart.join")}
          parts={{
            what: <Pick label={t("heart.joinLabel")} value={kind} options={(Object.keys(KINDS) as Kind[]).map((value) => ({ value, label: t(`heart.join.${value}`) }))} onChange={begin} />,
          }}
        />
      </p>
      {joins.length === 0 && <p className="mt-6">{t("heart.joinNone")}</p>}
      {joins.length > 0 && !join && (
        <div role="status" className="mt-6">
          <p className="text-h2 font-bold">{t("heart.reviewed").replace("{verses}", count("verse", joins.length, true))}</p>
          <Button size="lg" className="mt-6" onClick={() => begin(kind)}>
            {t("heart.again")}
          </Button>
        </div>
      )}
      {join && (
        <>
          <BigVerse key={join.tail} verseKey={join.tail} quiet />
          <VersePlace verseKey={join.tail} />
          <h2 className="mt-8 text-center text-h3 font-bold">{t("heart.whatNext")}</h2>
          <BigVerse key={join.head} verseKey={join.head} covered={shown ? undefined : 0} />
          {shown ? (
            <>
              <VersePlace verseKey={join.head} />
              <Grades
                verseKey={join.head}
                onGrade={() => {
                  setAt(at + 1);
                  setShown(false);
                  window.scrollTo(0, 0);
                }}
              />
            </>
          ) : (
            <Actions>
              <Button ref={look} size="lg" onClick={() => setShown(true)}>
                {t("heart.look")}
              </Button>
            </Actions>
          )}
        </>
      )}
    </Exercise>
  );
}
