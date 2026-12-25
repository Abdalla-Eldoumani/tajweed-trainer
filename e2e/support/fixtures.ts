import { test as base, expect } from "@playwright/test";
import { stubQuran } from "./stub-quran";
import { attachConsole } from "./console";
import { seedProgress } from "./seed";

export const test = base.extend<{ consoleErrors: string[] }>({
  context: async ({ context }, use) => {
    await stubQuran(context);
    await use(context);
  },
  consoleErrors: async ({ page }, use) => {
    await use(attachConsole(page));
  },
});

export { expect, seedProgress };
export { expectNoConsoleErrors } from "./console";
