"use client";

import { useCallback } from "react";
import type { InkedPart } from "./glyphs";
import { t, useTranslation } from "./i18n";

/** What a note says. It comes from the ink alone. A rule's name is only added where the API gives one. */
export function useNoteText(short = false): (part: Pick<InkedPart, "ink">) => string {
  const { lang } = useTranslation();
  return useCallback((part) => t(`note.${short ? "short." : ""}${part.ink}`, lang), [lang, short]);
}
