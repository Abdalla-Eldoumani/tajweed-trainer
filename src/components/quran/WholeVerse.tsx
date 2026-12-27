"use client";

import { useMemo, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { useNear } from "@/hooks/useNear";
import { useVerse } from "@/hooks/useVerse";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { NotedVerse, type NotedVerseProps } from "./NotedVerse";

interface WholeVerseProps extends Omit<NotedVerseProps, "page" | "words" | "texts" | "markup" | "covered"> {
  verseKey: string;
  /** Only the words from here to there, counted from 0. The others aren't in the page at all. */
  from?: number;
  to?: number;
  /** The first word to say by heart. From there to the end of the verse there are only lines. */
  covered?: number;
}

/** Any verse of the Qur'an, fetched when it comes near the screen. */
export function WholeVerse({ verseKey, from = 0, to, covered, className, ...rest }: WholeVerseProps) {
  const { t } = useTranslation();
  const root = useRef<HTMLDivElement>(null);
  const near = useNear(root);
  const { verse, failed, again } = useVerse(near ? verseKey : null);

  const part = useMemo(() => {
    if (!verse) return null;
    const end = to === undefined ? undefined : to + 1;
    return { page: verse.page, words: verse.words.slice(from, end), texts: verse.texts.slice(from, end), markup: verse.markup.slice(from, end) };
  }, [verse, from, to]);

  // The marker isn't one of its words.
  const lines = verse && covered !== undefined ? ([covered - from, verse.words.length - 1 - from] as const) : undefined;

  return (
    <div ref={root} className={cn("w-full", className)} style={part ? undefined : { minHeight: `${rest.min * 2.2}px` }} aria-busy={!part && !failed}>
      {part && <NotedVerse {...part} {...rest} covered={lines} />}
      {failed && (
        <p>
          {t("verse.failed")}{" "}
          <Button variant="ghost" onClick={again}>
            {t("player.tryAgain")}
          </Button>
        </p>
      )}
    </div>
  );
}
