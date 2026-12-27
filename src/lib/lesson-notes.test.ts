import { describe, expect, it } from "vitest";
import type { QuranicExample } from "@/lib/types";
import { findQuote, RULE_LETTERS } from "./lesson-notes";

const files = import.meta.glob<{ default: unknown }>("../data/content/*.json", { eager: true });

/** Every example in the lessons, with the rule it's listed under. */
function examplesIn(node: unknown, rule = ""): { example: QuranicExample; rule: string }[] {
  if (!node || typeof node !== "object") return [];
  if ("highlight_word" in node) return [{ example: node as QuranicExample, rule }];
  const own = "id" in node && String(node.id) in RULE_LETTERS ? String(node.id) : rule;
  return Object.values(node).flatMap((child) => examplesIn(child, own));
}

const examples = Object.values(files).flatMap((file) => examplesIn(file.default));

describe("the examples in the lessons", () => {
  it("are all here", () => {
    expect(examples).toHaveLength(50);
  });

  it.each(examples.map((own) => [`${own.example.surah}:${own.example.ayah} ${own.example.transliteration}`, own] as const))(
    "has a note under a letter of the word the rule is about in %s",
    (_, { example, rule }) => {
      const quote = findQuote(`${example.surah}:${example.ayah}`, example.arabic, rule, example.highlight_word)!;
      const said = quote.texts.join(" ");
      expect(said).toContain(example.arabic);
      expect(quote.words).toHaveLength(quote.markup.length);

      const noted = quote.words.flatMap(({ parts }, i) => (parts.some((part) => quote.noted.has(part)) ? [quote.texts[i]] : []));
      expect(noted).not.toHaveLength(0);
      // Where the rule joins two words, the letter may be in either of them.
      const about = example.highlight_word.split(" ");
      expect(noted.every((word) => about.some((part) => word.includes(part)))).toBe(true);
    },
  );
});
