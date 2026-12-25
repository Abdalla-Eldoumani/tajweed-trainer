import { describe, it, expect } from "vitest";
import type { ComponentProps } from "react";
import { render } from "@testing-library/react";
import { SettingsProvider } from "@/hooks/useSettings";
import { TajweedFollowText } from "./TajweedFollowText";

// Placeholder words, so no verse text gets typed into a test.
const FOUR_WORDS = 'alpha <tajweed class="ikhafa">beta</tajweed> gamma delta';

function show(props: Partial<ComponentProps<typeof TajweedFollowText>>) {
  const { container } = render(
    <SettingsProvider>
      <TajweedFollowText tajweedHtml={FOUR_WORDS} activeIdx={-1} segmentCount={4} {...props} />
    </SettingsProvider>,
  );
  const words = (selector: string) =>
    [...container.querySelectorAll(selector)].map((el) => el.textContent);
  return { lit: words(".mushaf-word-active"), blurred: words(".mushaf-word-blurred") };
}

describe("TajweedFollowText", () => {
  it("lights the word being said", () => {
    expect(show({ activeIdx: 1 }).lit).toEqual(["beta"]);
  });

  it("lights a verse whose colour runs across two words", () => {
    const tajweedHtml = 'al<tajweed class="ikhafa">f b</tajweed>et gamma';
    expect(show({ tajweedHtml, segmentCount: 3, activeIdx: 1 }).lit).toEqual(["bet"]);
  });

  it("lights a verse that opens with a quarter sign", () => {
    const tajweedHtml = '\u06de alpha beta <span class="end">1</span>';
    expect(show({ tajweedHtml, segmentCount: 2, activeIdx: 0 }).lit).toEqual(["alpha"]);
  });

  it("lights nothing when the timings cover a different number of words", () => {
    expect(show({ activeIdx: 1, segmentCount: 5 }).lit).toEqual([]);
  });

  it("blurs the words still to come", () => {
    expect(show({ activeIdx: 1, blurUnrevealed: true })).toEqual({
      lit: ["beta"],
      blurred: ["gamma", "delta"],
    });
  });

  it("blurs nothing when the timings cover a different number of words", () => {
    expect(show({ activeIdx: 1, segmentCount: 5, blurUnrevealed: true }).blurred).toEqual([]);
  });
});
