import type { BrowserContext } from "@playwright/test";

// The same key as in src/lib/storage.ts, which can't be imported here because it needs a browser.
export const STORAGE_KEY = "tajweed-trainer-progress";

export type ProgressSeed = Record<string, unknown>;

// Runs before the app's own scripts, on every page load.
export async function seedProgress(context: BrowserContext, partial: ProgressSeed): Promise<void> {
  const payload = JSON.stringify(partial);
  await context.addInitScript(
    ([key, value]) => {
      window.localStorage.setItem(key, value);
    },
    [STORAGE_KEY, payload] as const,
  );
}
