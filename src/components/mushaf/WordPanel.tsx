"use client";

import { useEffect, useState } from "react";
import { NotedVerse } from "@/components/quran/NotedVerse";
import { PlayWords } from "@/components/quran/PlayWords";
import { Button } from "@/components/ui/Button";
import { Check } from "@/components/ui/Check";
import { BackIcon, NextIcon } from "@/components/ui/icons";
import { PlayerError } from "@/components/ui/PlayerError";
import { PlayVerse } from "@/components/ui/PlayVerse";
import { ReciterPick } from "@/components/ui/ReciterPick";
import { Pick, Sentence } from "@/components/ui/Sentence";
import { StandIn } from "@/components/ui/StandIn";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useMemorization } from "@/hooks/useMemorization";
import { usePlayer } from "@/hooks/usePlayer";
import { useSettings } from "@/hooks/useSettings";
import { isInked } from "@/lib/glyphs";
import { useTranslation } from "@/lib/i18n";
import type { PageWord } from "@/lib/mushaf-page";
import { getWordsForVerse } from "@/lib/quran-api";
import { DEFAULT_RECITER_ID, hasGoodRecording } from "@/lib/reciters";
import type { SurahHeader, VerseWord } from "@/lib/types";
import { surahName } from "@/lib/utils";
import { RecitationCompare } from "./RecitationCompare";
import { ReciterCompare } from "./ReciterCompare";
import { TagEditor } from "./TagEditor";
import { VerseMeaning } from "./VerseMeaning";
import { VerseNotes } from "./VerseNotes";
import { VerseRepeat } from "./VerseRepeat";
import { WordRules } from "./WordRules";

const SPEEDS = [0.5, 0.75, 1] as const;

interface WordPanelProps {
  page: number;
  /** The word that was pressed, or the verse's marker for the verse by itself. */
  word: PageWord;
  /** All the words of its verse, the marker last. */
  verse: PageWord[];
  surah: SurahHeader;
  onMove: (word: PageWord) => void;
}

/** A word large with its notes, its sound and its meaning, and under it everything there is to do with its verse. */
export function WordPanel({ page, word, verse, surah, onMove }: WordPanelProps) {
  const { t, isAr } = useTranslation();
  const { settings, updateSettings } = useSettings();
  const { isMemorized, toggle: toggleMemorized } = useMemorization();
  const { isBookmarked, toggle: toggleBookmark } = useBookmarks();

  const error = usePlayer((s) => s.error);
  const ayah = Number(word.verse.split(":")[1]);
  const spoken = verse.slice(0, -1);
  const name = surahName(surah, isAr);
  const meaning = useMeaning(word.verse)?.[word.word];
  const before = verse[word.word - 1];
  const after = verse[word.word + 1];

  const playOn = () =>
    usePlayer.getState().playSurah(surah.number, ayah, surah.versesCount, { reciter: settings.reciter, speed: settings.playbackSpeed, surahName: name });

  return (
    <div className="space-y-6">
      {!word.marker && (
        <section>
          <NotedVerse
            page={page}
            words={[word.glyph]}
            texts={[word.text]}
            markup={[word.markup]}
            min={72}
            max={120}
            noteSize={20}
            notes={isInked}
          />
          <div className="mt-3 flex items-start justify-between gap-4">
            <div>
              {settings.showTransliteration && !isAr && meaning?.transliteration && <p className="text-h3">{meaning.transliteration}</p>}
              {settings.showTranslation && !isAr && meaning?.translation && <p className="text-soft">{meaning.translation}</p>}
              <PlayWords surah={surah.number} ayah={ayah} surahName={name} first={word.word} words={spoken.length} label={t("home.hearWord")} />
            </div>
            <div className="flex shrink-0">
              <Button variant="ghost" aria-label={t("read.wordBefore")} title={t("read.wordBefore")} disabled={!before} onClick={() => onMove(before)}>
                <BackIcon />
              </Button>
              <Button variant="ghost" aria-label={t("read.wordAfter")} title={t("read.wordAfter")} disabled={!after || after.marker} onClick={() => onMove(after)}>
                <NextIcon />
              </Button>
            </div>
          </div>
          <div className="mt-2">
            <WordRules parts={word.glyph.parts} />
          </div>
        </section>
      )}

      <section>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
          <PlayVerse surah={surah.number} ayah={ayah} surahName={name} label={t("player.playVerse")} variant="solid" />
          <Button variant="ghost" onClick={playOn}>
            {t("read.playOn")}
          </Button>
        </div>
        {!hasGoodRecording(surah.number, ayah, settings.reciter) && <StandIn reciter={settings.reciter} voice={DEFAULT_RECITER_ID} className="mt-3 text-soft" />}
        {/* On a phone the panel lies over the player, which says this too. */}
        {error && (
          <div className="mt-3 lg:hidden">
            <PlayerError error={error} />
          </div>
        )}
        <div className="mt-3">
          <Check checked={isMemorized(word.verse)} onChange={() => toggleMemorized(word.verse)}>
            {t("read.byHeartVerse")}
          </Check>
          <Check checked={isBookmarked(word.verse)} onChange={() => toggleBookmark(word.verse)}>
            {t("mushaf.bookmarkVerse")}
          </Check>
        </div>
      </section>

      <VerseMeaning verseKey={word.verse} />
      {settings.showWordByWord && <EveryWord verse={spoken} onMove={onMove} />}
      <VerseRepeat key={word.verse} surah={surah} ayah={ayah} words={spoken.map(({ text }) => text)} />
      <section className="space-y-4">
        <h3 className="text-h3 font-bold">{t("read.yours")}</h3>
        <VerseNotes key={word.verse} verseKey={word.verse} />
        <TagEditor key={`${word.verse} tags`} verseKey={word.verse} />
        <p className="text-small text-soft">{t("notes.privacy")}</p>
      </section>
      <RecitationCompare key={`${word.verse} take`} surah={surah.number} ayah={ayah} reciter={settings.reciter} />
      <ReciterCompare surah={surah.number} ayah={ayah} surahName={name} />
      <p className="border-t border-line pt-4 leading-loose">
        <Sentence
          text={t("read.listeningTo")}
          parts={{
            reciter: <ReciterPick value={settings.reciter} label={t("inlineControls.reciter")} onChange={(reciter) => updateSettings({ reciter })} />,
            speed: (
              <Pick
                label={t("inlineControls.speed")}
                value={settings.playbackSpeed}
                options={SPEEDS.map((value) => ({ value, label: t(`read.speed.${value}`) }))}
                onChange={(playbackSpeed) => updateSettings({ playbackSpeed })}
              />
            ),
          }}
        />
      </p>
    </div>
  );
}

/** Each word's sound and meaning, once they're here. Without a connection the panel does without them. */
function useMeaning(verseKey: string): VerseWord[] | null {
  const [got, setGot] = useState<{ key: string; words: VerseWord[] } | null>(null);
  useEffect(() => {
    let alive = true;
    getWordsForVerse(verseKey)
      .then((words) => alive && setGot({ key: verseKey, words }))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [verseKey]);
  return got?.key === verseKey ? got.words : null;
}

/** The whole verse word by word, for whoever turned that on in the settings. */
function EveryWord({ verse, onMove }: { verse: PageWord[]; onMove: (word: PageWord) => void }) {
  const { t } = useTranslation();
  const meanings = useMeaning(verse[0].verse);
  return (
    <section className="space-y-2">
      <h3 className="text-h3 font-bold">{t("read.everyWord")}</h3>
      <ol className="border-b border-line">
        {verse.map((word) => (
          <li key={word.word} className="border-t border-line">
            <button type="button" onClick={() => onMove(word)} className="flex w-full items-baseline justify-between gap-4 py-1.5 text-start hover:bg-wash">
              <span lang="en" dir="ltr">
                {meanings?.[word.word]?.translation ?? ""}
              </span>
              <span className="font-quran text-h3 leading-[1.9]" lang="ar" dir="rtl">
                {word.text}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
