"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "@/lib/i18n";
import { getResourceTafsirs, getResourceTranslations } from "@/lib/quran-api";
import { CURATED_TAFSIRS, CURATED_TRANSLATIONS, mergeResources } from "@/lib/reading-resources";
import type { TranslationResource } from "@/lib/types";
import { useSettings } from "./useSettings";

const SAHEEH = 20;
const IBN_KATHIR = 169;
const IBN_KATHIR_ARABIC = 14;

/** The translations and tafsirs there are, and the ones somebody chose. */
export function useSources() {
  const { settings } = useSettings();
  const { isAr } = useTranslation();
  const translations = useList(getResourceTranslations, CURATED_TRANSLATIONS, "english");
  const tafsirs = useList(getResourceTafsirs, CURATED_TAFSIRS, isAr ? "arabic" : "english");
  const chosen = settings.tafsirId ?? IBN_KATHIR;
  return {
    translations,
    translation: settings.translationId ?? SAHEEH,
    tafsirs,
    // One chosen in the other language gives way to Ibn Kathir in this one.
    tafsir: tafsirs.some(({ id }) => id === chosen) ? chosen : isAr ? IBN_KATHIR_ARABIC : IBN_KATHIR,
  };
}

/** The API's list in one language, and until it's here the few that are known to be on it. */
function useList(load: () => Promise<TranslationResource[]>, known: TranslationResource[], language: string): TranslationResource[] {
  const [all, setAll] = useState(known);
  useEffect(() => {
    let alive = true;
    load()
      .then((list) => alive && list.length > 0 && setAll(mergeResources(known, list)))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [load, known]);
  return all.filter(({ languageName }) => languageName === language);
}
