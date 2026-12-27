import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { SettingsProvider } from "@/hooks/useSettings";
import { quotedVerse } from "@/lib/quoted-verses";
import { NotedVerse } from "./NotedVerse";

// Nothing has a width here, and a verse waits for one.
beforeEach(() => vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(900));
afterEach(() => vi.restoreAllMocks());

function show(covered?: readonly [number, number]) {
  const verse = quotedVerse("1:2")!;
  const { container } = render(
    <SettingsProvider>
      <NotedVerse {...verse} min={40} max={60} notes={() => true} waiting={!!covered} covered={covered} />
    </SettingsProvider>,
  );
  return { verse, container, said: [...container.querySelectorAll(".q-text")].map((word) => word.textContent!.trim()) };
}

describe("NotedVerse", () => {
  it("has every word for whoever listens, searches or copies", () => {
    const { verse, said } = show();
    expect(said).toEqual(verse.texts);
  });

  it("leaves the covered words out of the page, and keeps their places", () => {
    // Four words and the marker
    const { verse, container, said } = show([1, 4]);
    expect(said).toEqual([verse.texts[0]]);
    for (const hidden of verse.texts.slice(1, 4)) expect(container.textContent).not.toContain(hidden);
    for (const { glyph } of verse.words.slice(1, 4)) expect(container.textContent).not.toContain(glyph);
    expect(container.querySelectorAll(".q-word")).toHaveLength(5);
    expect(container.querySelectorAll(".q-covered")).toHaveLength(3);
  });
});
