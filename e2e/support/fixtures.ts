import { test as base, expect } from "@playwright/test";
import { stubQuran } from "./stub-quran";
import { attachConsole } from "./console";

export const test = base.extend<{ consoleErrors: string[] }>({
  context: async ({ context }, use) => {
    await stubQuran(context);
    await use(context);
  },
  consoleErrors: async ({ page }, use) => {
    await use(attachConsole(page));
  },
});

export { expect };
export { day, readProgress, review, seedProgress } from "./seed";
export { expectNoConsoleErrors } from "./console";
