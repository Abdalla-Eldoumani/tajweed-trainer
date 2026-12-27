"use client";

import { useCallback } from "react";
import type { InkedPart } from "./glyphs";
import { t, useTranslation } from "./i18n";

/** What a note says. It comes from the ink, except for the two saads that are read with a seen. */
export function useNoteText(short = false): (part: Pick<InkedPart, "ink" | "rules">) => string {
  const { lang } = useTranslation();
  return useCallback((part) => t(part.rules.includes("seen") ? "note.seen" : `note.${short ? "short." : ""}${part.ink}`, lang), [lang, short]);
}
