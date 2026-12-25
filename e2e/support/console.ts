import { expect, type Page } from "@playwright/test";

export function attachConsole(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(String(error)));
  return errors;
}

// There's no favicon.ico, only icon.svg, and some browsers ask for it anyway.
const ALLOW: RegExp[] = [/favicon\.ico/i, /Failed to load resource.*404.*(favicon|\.ico)/i];

export function expectNoConsoleErrors(errors: string[]): void {
  const real = errors.filter((error) => !ALLOW.some((pattern) => pattern.test(error)));
  expect(real, real.join("\n")).toHaveLength(0);
}
