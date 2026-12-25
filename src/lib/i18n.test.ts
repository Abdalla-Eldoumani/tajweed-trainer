import { describe, it, expect } from "vitest";
import { t } from "@/lib/i18n";

const sources = import.meta.glob<string>(["../**/*.{ts,tsx}", "!../**/*.test.*"], {
  query: "?raw",
  import: "default",
  eager: true,
});

const keys = new Set(
  Object.values(sources).flatMap((code) => Array.from(code.matchAll(/\bt\("([^"]+)"\)/g), (m) => m[1])),
);

describe("interface strings", () => {
  it("finds the strings the interface asks for", () => {
    expect(keys.size).toBeGreaterThan(300);
  });

  // t() answers a missing key with the key itself, which would show on the page.
  it.each([...keys])("%s has words in English and Arabic", (key) => {
    expect(t(key, "en")).not.toBe(key);
    expect(t(key, "ar")).not.toBe(key);
  });
});
