import type { TranslationResource } from "./types";

// The few that are always there, with their ids at Quran.com. The others come from its list when there's a connection,
// and the texts themselves always do.

export const CURATED_TRANSLATIONS: TranslationResource[] = [
  { id: 20, name: "Saheeh International", authorName: "Saheeh International", languageName: "english" },
  { id: 85, name: "M.A.S. Abdel Haleem", authorName: "M.A.S. Abdel Haleem", languageName: "english" },
];

export const CURATED_TAFSIRS: TranslationResource[] = [
  { id: 169, name: "Ibn Kathir (abridged)", authorName: "Ibn Kathir", languageName: "english" },
  { id: 14, name: "تفسير ابن كثير", authorName: "ابن كثير", languageName: "arabic" },
];

/** Both lists in one, by id. Where both have one, the name from here stays. */
export function mergeResources(own: TranslationResource[], fetched: TranslationResource[]): TranslationResource[] {
  const byId = new Map([...fetched, ...own].map((resource) => [resource.id, resource]));
  return [...byId.values()].sort((a, b) => a.id - b.id);
}
