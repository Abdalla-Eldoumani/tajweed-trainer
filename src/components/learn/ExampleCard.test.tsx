import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { SettingsProvider } from "@/hooks/useSettings";
import { getVerseSnapshot } from "@/lib/verse-snapshots";
import type { QuranicExample } from "@/lib/types";
import { ExampleCard } from "./ExampleCard";

const files = import.meta.glob<{ default: unknown }>("../../data/content/*.json", { eager: true });

function examplesIn(node: unknown): QuranicExample[] {
  if (!node || typeof node !== "object") return [];
  if ("highlight_word" in node) return [node as QuranicExample];
  return Object.values(node).flatMap(examplesIn);
}

const examples = Object.values(files).flatMap((file) => examplesIn(file.default));

describe("ExampleCard", () => {
  it("finds the lesson examples", () => {
    expect(examples).toHaveLength(43);
  });

  it.each(examples.map((e) => [`${e.surah}:${e.ayah} ${e.transliteration}`, e] as const))(
    "marks one place in %s, the word the rule is about",
    (_, example) => {
      const { container } = render(
        <SettingsProvider>
          <ExampleCard example={example} />
        </SettingsProvider>,
      );
      const marks = [...container.querySelectorAll("mark")];
      expect(marks).toHaveLength(1);

      // The coloured text spells some marks differently, so place the word by counting.
      const verse = getVerseSnapshot(example.surah, example.ayah)!.arabic;
      const wordsBefore = (node: Node) => {
        const range = document.createRange();
        range.setStart(container.querySelector(".tajweed-text")!, 0);
        range.setEnd(node, 0);
        return range.toString().trim().split(/\s+/).filter(Boolean).length;
      };
      const at = wordsBefore(marks[0]);
      const plain = verse.split(" ").slice(at, at + example.highlight_word.split(" ").length).join(" ");
      expect(plain).toContain(example.highlight_word);
    },
  );
});
