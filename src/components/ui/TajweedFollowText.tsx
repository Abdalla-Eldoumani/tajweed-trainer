"use client";

import { Fragment, useMemo } from "react";
import { cn } from "@/lib/utils";
import { useSettings } from "@/hooks/useSettings";
import { sanitizeTajweedHtml } from "@/lib/sanitize";
import { canAlign } from "@/lib/follow-along";
import { splitWords, tailStart } from "@/lib/verse-words";

interface TajweedFollowTextProps {
  tajweedHtml: string;
  // The word being said, counted from 0, or -1 between words.
  activeIdx: number;
  // How many words the audio timings cover.
  segmentCount: number;
  // Blur the words the reciter hasn't reached.
  blurUnrevealed?: boolean;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const FONT_SIZE_MAP: Record<string, "sm" | "md" | "lg" | "xl"> = {
  normal: "md",
  large: "lg",
  xlarge: "xl",
};

// The verse being recited, with the current word lit. When the timings and the
// verse have different word counts, nothing is lit or blurred.
export function TajweedFollowText({
  tajweedHtml,
  activeIdx,
  segmentCount,
  blurUnrevealed = false,
  size,
  className,
}: TajweedFollowTextProps) {
  const { settings } = useSettings();
  const resolvedSize = size ?? FONT_SIZE_MAP[settings.fontSize] ?? "md";

  const words = useMemo(() => splitWords(sanitizeTajweedHtml(tajweedHtml)), [tajweedHtml]);
  const aligned = canAlign(segmentCount, words.filter((w) => w.spoken !== null).length);
  const reveal = aligned && blurUnrevealed;

  const tail = Math.max(0, tailStart(words));
  const word = ({ html, spoken }: (typeof words)[number], i: number) => (
    <Fragment key={i}>
      {i > 0 && " "}
      <span
        className={cn(
          aligned && spoken !== null && spoken === activeIdx && "mushaf-word-active",
          reveal && spoken !== null && spoken > activeIdx && "mushaf-word-blurred",
        )}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </Fragment>
  );

  return (
    <span
      dir="rtl"
      lang="ar"
      className={cn(
        "font-quran leading-[2] tajweed-text",
        {
          "text-arabic-sm": resolvedSize === "sm",
          "text-arabic-md": resolvedSize === "md",
          "text-arabic-lg": resolvedSize === "lg",
          "text-arabic-xl": resolvedSize === "xl",
        },
        className,
        reveal && "mushaf-reveal-active",
      )}
    >
      {words.slice(0, tail).map(word)}
      {tail > 0 && " "}
      <span className="verse-tail">{words.slice(tail).map(word)}</span>
    </span>
  );
}
