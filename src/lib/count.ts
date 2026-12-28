// A number with its noun. English has two forms. Arabic has a form for one, for two, for 3 to 10, for 11 to 99,
// and for whole hundreds, and the one for two also changes with its place in the sentence.

import { useCallback } from "react";
import { useTranslation } from "./i18n";
import type { Language } from "./types";
import { toArabicIndic } from "./utils";

interface Noun {
  en: [one: string, more: string];
  ar: { one: string; two: string; twoAfter: string; few: string; many: string; other: string };
}

const NOUNS = {
  verse: { en: ["verse", "verses"], ar: { one: "آية واحدة", two: "آيتان", twoAfter: "آيتين", few: "آيات", many: "آية", other: "آية" } },
  word: { en: ["word", "words"], ar: { one: "كلمة واحدة", two: "كلمتان", twoAfter: "كلمتين", few: "كلمات", many: "كلمة", other: "كلمة" } },
  page: { en: ["page", "pages"], ar: { one: "صفحة واحدة", two: "صفحتان", twoAfter: "صفحتين", few: "صفحات", many: "صفحة", other: "صفحة" } },
  question: { en: ["question", "questions"], ar: { one: "سؤال واحد", two: "سؤالان", twoAfter: "سؤالين", few: "أسئلة", many: "سؤالًا", other: "سؤال" } },
  lesson: { en: ["lesson", "lessons"], ar: { one: "درس واحد", two: "درسان", twoAfter: "درسين", few: "دروس", many: "درسًا", other: "درس" } },
  day: { en: ["day", "days"], ar: { one: "يوم واحد", two: "يومان", twoAfter: "يومين", few: "أيام", many: "يومًا", other: "يوم" } },
  time: { en: ["time", "times"], ar: { one: "مرة واحدة", two: "مرتان", twoAfter: "مرتين", few: "مرات", many: "مرة", other: "مرة" } },
  minute: { en: ["minute", "minutes"], ar: { one: "دقيقة واحدة", two: "دقيقتان", twoAfter: "دقيقتين", few: "دقائق", many: "دقيقة", other: "دقيقة" } },
  mistake: { en: ["mistake", "mistakes"], ar: { one: "خطأ واحد", two: "خطآن", twoAfter: "خطأين", few: "أخطاء", many: "خطأً", other: "خطأ" } },
} satisfies Record<string, Noun>;

export type Counted = keyof typeof NOUNS;

const arabic = new Intl.PluralRules("ar");

/** "12 verses". `after` is for a noun that a verb or a preposition acts on, which in Arabic is another form of two. */
export function count(noun: Counted, n: number, lang: Language, after = false): string {
  const { en, ar } = NOUNS[noun];
  if (lang !== "ar") return `${n.toLocaleString("en")} ${en[n === 1 ? 0 : 1]}`;
  if (n === 1) return ar.one;
  if (n === 2) return after ? ar.twoAfter : ar.two;
  const form = arabic.select(n);
  return `${toArabicIndic(n)} ${form === "few" || form === "many" ? ar[form] : ar.other}`;
}

export function useCount(): (noun: Counted, n: number, after?: boolean) => string {
  const { lang } = useTranslation();
  return useCallback((noun, n, after) => count(noun, n, lang, after), [lang]);
}
