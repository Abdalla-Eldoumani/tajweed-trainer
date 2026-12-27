"use client";

import { useMemo } from "react";
import type { InkedPart } from "@/lib/glyphs";
import type { Inking } from "@/lib/page-font";
import { quotedVerse } from "@/lib/quoted-verses";
import { NotedVerse } from "./NotedVerse";

interface QuotedWordsProps {
  verseKey: string;
  /** Positions in the verse, counted from 1. The whole verse without them. */
  first?: number;
  last?: number;
  min: number;
  max: number;
  noteSize?: number;
  align?: "center" | "start";
  notes?: (part: InkedPart, word: number) => boolean;
  inking?: Inking;
  className?: string;
}

/** Words from one of the verses the site keeps with it, so they're there offline too. */
export function QuotedWords({ verseKey, first = 1, last = first, ...rest }: QuotedWordsProps) {
  const verse = useMemo(() => quotedVerse(verseKey), [verseKey]);
  const words = useMemo(() => verse?.words.slice(first - 1, last) ?? [], [verse, first, last]);
  const texts = useMemo(() => verse?.texts.slice(first - 1, last), [verse, first, last]);
  const markup = useMemo(() => verse?.markup.slice(first - 1, last), [verse, first, last]);
  if (!verse) return null;
  return <NotedVerse page={verse.page} words={words} texts={texts} markup={markup} {...rest} />;
}
