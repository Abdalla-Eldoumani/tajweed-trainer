"use client";

import { useEffect, useRef, useState } from "react";
import { PlayWords } from "@/components/quran/PlayWords";
import { Button } from "@/components/ui/Button";
import { Pick, Sentence } from "@/components/ui/Sentence";
import { useMemorization } from "@/hooks/useMemorization";
import { useSettings } from "@/hooks/useSettings";
import { useVerse } from "@/hooks/useVerse";
import { useCount } from "@/lib/count";
import { useTranslation } from "@/lib/i18n";
import { resolveRevisionReciter } from "@/lib/revision-reciter";
import { toArabicIndic } from "@/lib/utils";
import { CHUNK_SIZE_PRESETS, DEFAULT_CHUNK_SIZE, splitIntoChunks } from "@/lib/verse-segments";
import { Actions, BigVerse, Exercise, KnowIt, VersePlace } from "./Exercise";
import { Grades } from "./Grades";
import { useVersePick } from "./useVersePick";

/** A verse learned a few words at a time, and then joined up again piece by piece. */
export function Pieces() {
  const { t, isAr } = useTranslation();
  const count = useCount();
  const { settings } = useSettings();
  const { isMemorized } = useMemorization();
  const { verseKey, parts } = useVersePick(true);
  const [size, setSize] = useState<number>(DEFAULT_CHUNK_SIZE);
  const { verse } = useVerse(verseKey);
  const total = verse ? verse.words.length - 1 : 0;
  const pieces = splitIntoChunks(total, size);

  // First every piece by itself, then every join with the piece after it covered, then the grade.
  const chosen = `${verseKey} ${size}`;
  const [own, setOwn] = useState({ chosen, step: 0, shown: false });
  const { step, shown } = own.chosen === chosen ? own : { step: 0, shown: false };
  const go = (to: number, uncovered = false) => setOwn({ chosen, step: to, shown: uncovered });
  const joining = step - pieces.length;
  const whole = pieces.length < 2 || joining >= pieces.length - 1;
  const piece = pieces[step];

  const action = useRef<HTMLButtonElement>(null);
  const started = own.chosen === chosen;
  useEffect(() => {
    if (started) action.current?.focus({ preventScroll: true });
  }, [started, step, shown]);

  const [surah, ayah] = (verseKey ?? "1:1").split(":").map(Number);
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  // The marker belongs to the last piece.
  const upTo = (i: number) => (i === pieces.length - 1 ? total : pieces[i].endWordIdx);

  return (
    <Exercise id="pieces" any>
      <p className="mt-3 leading-loose">
        <Sentence
          text={t("heart.piecePick")}
          parts={{
            ...parts,
            size: <Pick label={t("heart.pieceSize")} value={size} options={CHUNK_SIZE_PRESETS.map((value) => ({ value, label: count("word", value, true) }))} onChange={setSize} />,
          }}
        />
      </p>
      {verseKey && whole && (
        <>
          <BigVerse key={verseKey} verseKey={verseKey} />
          {total > 0 && (
            <>
              <VersePlace verseKey={verseKey} />
              <p className="my-4 text-center">{t(pieces.length < 2 ? "heart.tooShort" : "heart.wholeVerse")}</p>
              {isMemorized(verseKey) ? (
                <Grades key={chosen} verseKey={verseKey} onGrade={() => go(0)} onSkip={() => go(0)} />
              ) : (
                <Actions>
                  <KnowIt verseKey={verseKey} />
                  {pieces.length > 1 && (
                    <Button size="lg" variant="outline" onClick={() => go(0)}>
                      {t("heart.fromTheStart")}
                    </Button>
                  )}
                </Actions>
              )}
            </>
          )}
        </>
      )}
      {verseKey && !whole && joining < 0 && (
        <>
          <BigVerse key={`${chosen} ${step}`} verseKey={verseKey} from={piece.startWordIdx} to={upTo(step)} />
          <div className="mb-4 text-center">
            <PlayWords surah={surah} ayah={ayah} first={piece.startWordIdx} last={piece.endWordIdx} words={total} reciter={resolveRevisionReciter(settings)} label={t("lesson.hearIt")} />
            <p className="mt-2">{t("heart.piece").replace("{n}", num(step + 1)).replace("{total}", num(pieces.length))}</p>
          </div>
          <Actions>
            <Button ref={action} size="lg" onClick={() => go(step + 1)}>
              {t(step + 1 < pieces.length ? "heart.nextPiece" : "heart.joinPieces")}
            </Button>
          </Actions>
        </>
      )}
      {verseKey && !whole && joining >= 0 && (
        <>
          <BigVerse key={`${chosen} joined ${joining}`} verseKey={verseKey} to={upTo(joining + 1)} covered={shown ? undefined : pieces[joining].endWordIdx + 1} />
          <div className="mb-4 text-center">
            <PlayWords surah={surah} ayah={ayah} first={0} last={pieces[joining + 1].endWordIdx} words={total} reciter={resolveRevisionReciter(settings)} label={t("lesson.hearIt")} />
            <p className="mt-2">{t("heart.sayOn")}</p>
          </div>
          <Actions>
            <Button ref={action} size="lg" onClick={() => (shown ? go(step + 1) : go(step, true))}>
              {t(shown ? "common.next" : "heart.showPiece")}
            </Button>
          </Actions>
        </>
      )}
    </Exercise>
  );
}
