"use client";

import { useMemo } from "react";
import { NotedVerse } from "@/components/quran/NotedVerse";
import type { InkedPart } from "@/lib/glyphs";
import { useTranslation } from "@/lib/i18n";
import { answeredWords } from "@/lib/lesson-notes";
import type { PracticeQuestion } from "@/lib/types";

interface WordsProps {
  question: PracticeQuestion;
  /** With its colours and notes. They'd give the answer away before it's answered. */
  answered: boolean;
  min: number;
  max: number;
  noteSize: number;
  align?: "center" | "start";
}

/** The words a question is about, all in black until it's answered. */
export function Words({ question, answered, ...sizes }: WordsProps) {
  const { t } = useTranslation();
  const { example, moduleId, explanation } = question;
  const own = useMemo(
    () => answeredWords(moduleId, `${example.surah}:${example.ayah}`, example.arabic, explanation.lessonAnchor),
    [moduleId, example, explanation],
  );
  const notes = useMemo(() => {
    if (!own || own.noted.size === 0) return undefined;
    // A letter that the mushaf leaves black says its note by name, and the others by their ink.
    return (part: InkedPart) => own.noted.has(part) && (part.ink === "plain" ? t(`note.${part.rules[0]}`) : true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- t only changes with the language, and that changes own's notes too
  }, [own]);

  if (!own) return null;
  return (
    <NotedVerse
      {...sizes}
      page={own.page}
      words={own.words}
      texts={own.texts}
      markup={own.markup}
      inking={answered ? own.inking : "plain"}
      notes={notes}
      waiting={!answered}
      drop={answered}
    />
  );
}
