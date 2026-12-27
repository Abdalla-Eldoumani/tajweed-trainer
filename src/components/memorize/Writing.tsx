"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Check } from "@/components/ui/Check";
import { Sentence } from "@/components/ui/Sentence";
import { useSettings } from "@/hooks/useSettings";
import { useVerse } from "@/hooks/useVerse";
import { useCount } from "@/lib/count";
import { useTranslation } from "@/lib/i18n";
import { wordsMatch } from "@/lib/word-compare";
import { toArabicIndic } from "@/lib/utils";
import { BigVerse, Exercise, VersePlace } from "./Exercise";
import { Grades } from "./Grades";
import { useVersePick } from "./useVersePick";

/** A verse typed from memory. The words that are right appear in their places. Nothing that's typed is kept. */
export function Writing() {
  const { t, isAr } = useTranslation();
  const count = useCount();
  const { settings, updateSettings } = useSettings();
  const { verseKey, parts } = useVersePick();
  const { verse } = useVerse(verseKey);
  const total = verse ? verse.words.length - 1 : 0;

  const [own, setOwn] = useState({ verseKey, word: 0, mistakes: 0 });
  const { word, mistakes } = own.verseKey === verseKey ? own : { word: 0, mistakes: 0 };
  const [typed, setTyped] = useState("");
  const [wrong, setWrong] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const loose = settings.diacriticInsensitive ?? false;
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));

  useEffect(() => {
    if (total > 0) field.current?.focus({ preventScroll: true });
  }, [verseKey, total, word]);
  useEffect(() => {
    setTyped("");
    setWrong(false);
  }, [verseKey]);

  const goOn = (missed: number) => {
    setOwn({ verseKey, word: word + 1, mistakes: mistakes + missed });
    setTyped("");
    setWrong(false);
  };
  const look = () => {
    if (!verse || !typed.trim()) return;
    if (wordsMatch(typed, verse.texts[word], { diacriticInsensitive: loose })) return goOn(0);
    setWrong(true);
    setOwn({ verseKey, word, mistakes: mistakes + 1 });
  };
  const again = () => setOwn({ verseKey, word: 0, mistakes: 0 });
  const done = total > 0 && word >= total;

  return (
    <Exercise id="writing" at={total > 0 && !done ? t("practice.questionOf").replace("{current}", num(word + 1)).replace("{total}", num(total)) : undefined}>
      <p className="mt-3 leading-loose">
        <Sentence text={t("heart.versePick")} parts={parts} />
      </p>
      {verseKey && (
        <>
          <BigVerse key={verseKey} verseKey={verseKey} covered={done ? undefined : word} />
          {done ? (
            <>
              <VersePlace verseKey={verseKey} />
              <p role="status" className="mt-4 text-center">
                {mistakes === 0 ? t("heart.noMistake") : t("heart.withMistakes").replace("{mistakes}", count("mistake", mistakes))}
              </p>
              {/* After a mistake an honest answer is one key away. */}
              <Grades key={verseKey} verseKey={verseKey} likely={mistakes > 0 ? "hard" : "good"} onGrade={again} onSkip={again} />
            </>
          ) : (
            total > 0 && (
              <form
                className="mx-auto max-w-read"
                onSubmit={(event) => {
                  event.preventDefault();
                  look();
                }}
              >
                <label htmlFor="word" className="block">
                  {t("heart.nextWord")}
                </label>
                <div className="mt-1 flex gap-3">
                  <input
                    id="word"
                    ref={field}
                    lang="ar"
                    dir="rtl"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    className="field min-w-0 flex-1 text-h2 font-normal leading-normal"
                    aria-describedby="said"
                    aria-invalid={wrong || undefined}
                    value={typed}
                    onChange={(event) => {
                      setTyped(event.target.value);
                      setWrong(false);
                    }}
                  />
                  <Button type="submit">{t("heart.check")}</Button>
                </div>
                <div id="said" role="status" className="mt-2 min-h-tap">
                  {wrong && (
                    <p>
                      {t("heart.notIt")}{" "}
                      <Button variant="ghost" onClick={() => goOn(0)}>
                        {t("heart.showWord")}
                      </Button>
                    </p>
                  )}
                </div>
                <Check checked={!loose} onChange={(strict) => updateSettings({ diacriticInsensitive: !strict })}>
                  {t("heart.marksCount")}
                </Check>
              </form>
            )
          )}
        </>
      )}
    </Exercise>
  );
}
