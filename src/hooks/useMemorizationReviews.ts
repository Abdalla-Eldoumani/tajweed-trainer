"use client";

import { useState, useEffect, useCallback } from "react";
import {
  getMemorizationReviews,
  getProgress,
  getSettings,
  setMemorizationReview,
  getNewVersesIntroducedToday,
  recordNewVerseIntroduced,
  updateMemorizationStreak,
  recordJournalRevision,
} from "@/lib/storage";
import { subscribeProgressChanged } from "@/lib/progress-events";
import { getDueFromUniverse } from "@/lib/spaced-repetition";
import { gradeRecall, previewIntervals } from "@/lib/recall-scheduler";
import { composeDailyQueue } from "@/lib/murajaah-queue";
import { useSettings } from "@/hooks/useSettings";
import type { RecallGrade, Sm2State } from "@/lib/types";

/** Today's verses to go over, straight from storage, for an exercise that takes its list once. */
export function dueToday(): string[] {
  const reviews = getMemorizationReviews();
  return composeDailyQueue({
    dueKeys: getDueFromUniverse(getProgress().memorizedVerses, reviews),
    reviews,
    newVersesIntroducedToday: getNewVersesIntroducedToday(),
    newVerseCap: getSettings().newVerseCap ?? 5,
  }).order;
}

/**
 * When each verse that's known comes back, and how a verse went. The quizzes have a schedule of their own, in
 * useReviews. Empty until it has read the storage, so the server's page and the first one here are the same.
 */
export function useMemorizationReviews() {
  const [reviews, setReviews] = useState<Record<string, Sm2State>>({});
  const { settings } = useSettings();
  const modifier = settings.reviewIntervalModifier ?? 1.0;

  useEffect(() => {
    const read = () => setReviews(getMemorizationReviews());
    read();
    return subscribeProgressChanged(read);
  }, []);

  /** Every exercise that ends with a grade comes through here. */
  const recordReview = useCallback(
    (verseKey: string, grade: RecallGrade) => {
      const before = getMemorizationReviews()[verseKey];
      setMemorizationReview(verseKey, gradeRecall(before, grade, new Date(), modifier));
      // The first grade a verse ever gets uses up one of the day's new verses.
      if (!before) recordNewVerseIntroduced();
      updateMemorizationStreak();
      recordJournalRevision();
    },
    [modifier],
  );

  /** In how many days each grade would bring the verse back. */
  const preview = useCallback((verseKey: string): Record<RecallGrade, number> => previewIntervals(reviews[verseKey], modifier), [reviews, modifier]);

  /** Today's list. Only verses that were never gone over are held back by the number for a day. */
  const composeToday = useCallback(
    (memorized: Iterable<string>) =>
      composeDailyQueue({
        dueKeys: getDueFromUniverse(memorized, reviews),
        reviews,
        newVersesIntroducedToday: getNewVersesIntroducedToday(),
        newVerseCap: settings.newVerseCap ?? 5,
      }),
    [reviews, settings.newVerseCap],
  );

  return { reviews, recordReview, composeToday, preview };
}
