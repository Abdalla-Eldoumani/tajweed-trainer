import type { BrowserContext, Page } from "@playwright/test";

// The same key as in src/lib/storage.ts, which can't be imported here because it needs a browser.
export const STORAGE_KEY = "tajweed-trainer-progress";

export type ProgressSeed = Record<string, unknown>;

/** Runs before the app's own scripts, in every tab once. After that the app's own copy is the one that counts. */
export async function seedProgress(context: BrowserContext, partial: ProgressSeed): Promise<void> {
  await context.addInitScript(
    ([key, value]) => {
      if (window.sessionStorage.getItem("seeded")) return;
      window.sessionStorage.setItem("seeded", "yes");
      window.localStorage.setItem(key, value);
    },
    [STORAGE_KEY, JSON.stringify(partial)] as const,
  );
}

export const readProgress = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || "{}"), STORAGE_KEY);

/** So many days from today, the way the app writes a day. */
export function day(from = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + from);
  return date.toLocaleDateString("en-CA");
}

/** What the app keeps about a verse that was gone over `ago` days ago and is due in `due`. */
export const review = (due: number, { every = 7, ago = 5, seen = 3, right = 3, lapses = 0 } = {}) => ({
  repetitions: 3,
  easeFactor: 2.5,
  intervalDays: every,
  nextDueDate: day(due),
  lastReviewedDate: day(-ago),
  timesSeen: seen,
  timesCorrect: Math.min(right, seen),
  lapses,
});
