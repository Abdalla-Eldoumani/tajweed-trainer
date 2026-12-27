import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";
import type { Language, SurahHeader } from "./types";

// Without the names of our own sizes it takes text-small for a colour and drops it.
const twMerge = extendTailwindMerge({
  extend: { classGroups: { "font-size": [{ text: ["small", "body", "h3", "h2", "h1"] }] } },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type SurahNameInput = string | { en: string; ar?: string };

export function formatSurahReference(
  name: SurahNameInput,
  surah: number,
  ayah: number,
  locale: Language = "en",
): string {
  const surahName =
    typeof name === "string"
      ? name
      : locale === "ar" && name.ar
      ? name.ar
      : name.en;
  const ref = locale === "ar" ? `${toArabicIndic(surah)}:${toArabicIndic(ayah)}` : `${surah}:${ayah}`;
  return `${curly(surahName)} (${ref})`;
}

/** Printed quotes for typewriter ones. A word that starts with one has an ayn, as in 'Asim, and that's an opening quote too. */
export function curly(text: string): string {
  return text
    .replace(/(^|[\s([])'/g, "$1\u2018")
    .replace(/'/g, "\u2019")
    .replace(/(^|[\s([])"/g, "$1\u201c")
    .replace(/"/g, "\u201d");
}

export const surahName = (surah: Pick<SurahHeader, "nameArabic" | "nameSimple">, isAr: boolean): string =>
  isAr ? surah.nameArabic : curly(surah.nameSimple);

const ARABIC_INDIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

export function toArabicIndic(value: number | string): string {
  return String(value).replace(/\d/g, (d) => ARABIC_INDIC_DIGITS[Number(d)] ?? d);
}

// Playback speed as shown on a control: "0.75×", or "٠٫٧٥×" under the Arabic
// locale (Arabic-Indic digits with the Arabic decimal separator).
export function formatSpeed(speed: number, isAr: boolean): string {
  const digits = String(speed);
  return isAr ? `${toArabicIndic(digits).replace(".", "٫")}×` : `${digits}×`;
}
