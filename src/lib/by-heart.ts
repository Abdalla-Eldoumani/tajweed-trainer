// What somebody knows of a part of the Qur'an, how long ago they went over it, and where they slip.

import { errorScore, freshness } from "./memorization-strength";
import { getDueFromUniverse } from "./spaced-repetition";
import type { Sm2State } from "./types";

export type Reviews = Record<string, Sm2State>;

export interface Standing {
  /** How many verses there are, and how many of them are known. */
  verses: number;
  known: number;
  /** Known verses that are due today. */
  due: number;
  slips: number;
  /** The last day that any of them was gone over, or null. */
  last: string | null;
}

export function standing(keys: readonly string[], known: ReadonlySet<string>, reviews: Reviews, now: Date = new Date()): Standing {
  const own = keys.filter((key) => known.has(key));
  const days = own.map((key) => reviews[key]?.lastReviewedDate).filter((day) => !!day);
  return {
    verses: keys.length,
    known: own.length,
    due: getDueFromUniverse(own, reviews, now).length,
    slips: own.reduce((sum, key) => sum + errorScore(reviews[key]), 0),
    last: days.length > 0 ? days.reduce((latest, day) => (day > latest ? day : latest)) : null,
  };
}

/** What the drawing of the mushaf can show. */
export const VIEWS = ["known", "when", "slips"] as const;
export type View = (typeof VIEWS)[number];

/** How dark the ink of a verse is. 0 is for one that isn't known. */
export type Shade = 0 | 1 | 2 | 3;

export function shadeOf(view: View, key: string, known: ReadonlySet<string>, reviews: Reviews, now: Date): Shade {
  if (!known.has(key)) return 0;
  if (view === "known") return 3;
  if (view === "slips") {
    const slips = errorScore(reviews[key]);
    return slips === 0 ? 1 : slips < 3 ? 2 : 3;
  }
  // 1 on the day it was gone over, and 0 when it's due again.
  const fresh = freshness(reviews[key], now);
  return fresh > 0.66 ? 3 : fresh > 0.33 ? 2 : 1;
}
