// The rules api.quran.com names on the letters of the Qur'an, over all 6,236 verses, and the ink the mushaf
// prints each one in. It has no name for a heavy letter, so that one is only an ink.

import { INKS, type Ink } from "./inks";

export interface Rule {
  /** The name in the API's coloured text and in the glyph data. */
  id: string;
  ink: Ink;
  nameEn: string;
  nameAr: string;
  /** Where it's taught. Hamzat al-wasl, the silent letters and two kinds of merging aren't in one lesson. */
  lesson?: string;
}

export const RULES: Rule[] = [
  { id: "ham_wasl", ink: "silent", nameEn: "Hamzat al-Wasl", nameAr: "همزة الوصل" },
  { id: "slnt", ink: "silent", nameEn: "Silent letter", nameAr: "حرف لا يُنطق" },
  { id: "laam_shamsiyah", ink: "silent", nameEn: "Laam Shamsiyyah", nameAr: "لام شمسية", lesson: "/learn/laam-raa#laam-shamsiyyah" },
  { id: "idgham_wo_ghunnah", ink: "silent", nameEn: "Idgham without Ghunnah", nameAr: "إدغام بلا غنة", lesson: "/learn/noon-sakinah#idgham-without-ghunnah" },
  { id: "idgham_mutajanisayn", ink: "silent", nameEn: "Idgham Mutajanisayn", nameAr: "إدغام متجانسين" },
  { id: "idgham_mutaqaribayn", ink: "silent", nameEn: "Idgham Mutaqaribayn", nameAr: "إدغام متقاربين" },
  { id: "madda_normal", ink: "hold2", nameEn: "Natural madd", nameAr: "مدّ طبيعي", lesson: "/learn/madd#madd-tabeeee" },
  { id: "madda_permissible", ink: "hold246", nameEn: "Madd when you stop", nameAr: "مدّ عارض للسكون أو لين", lesson: "/learn/madd#madd-arid" },
  { id: "madda_obligatory", ink: "hold45", nameEn: "Madd before a Hamzah", nameAr: "مدّ متصل أو منفصل", lesson: "/learn/madd#madd-muttasil" },
  { id: "madda_obligatory_mottasel", ink: "hold45", nameEn: "Madd Muttasil", nameAr: "مدّ متصل", lesson: "/learn/madd#madd-muttasil" },
  { id: "madda_obligatory_monfasel", ink: "hold45", nameEn: "Madd Munfasil", nameAr: "مدّ منفصل", lesson: "/learn/madd#madd-munfasil" },
  { id: "madda_necessary", ink: "hold6", nameEn: "Madd Lazim", nameAr: "مدّ لازم", lesson: "/learn/madd#madd-lazim" },
  { id: "ghunnah", ink: "nose", nameEn: "Ghunnah", nameAr: "غُنّة", lesson: "/learn/ghunnah" },
  { id: "ikhafa", ink: "nose", nameEn: "Ikhfaa", nameAr: "إخفاء", lesson: "/learn/noon-sakinah#ikhfaa" },
  { id: "ikhafa_shafawi", ink: "nose", nameEn: "Ikhfaa Shafawi", nameAr: "إخفاء شفوي", lesson: "/learn/meem-sakinah#ikhfaa-shafawi" },
  { id: "iqlab", ink: "nose", nameEn: "Iqlab", nameAr: "إقلاب", lesson: "/learn/noon-sakinah#iqlab" },
  { id: "idgham_shafawi", ink: "nose", nameEn: "Idgham Shafawi", nameAr: "إدغام شفوي", lesson: "/learn/meem-sakinah#idgham-shafawi" },
  { id: "idgham_ghunnah", ink: "nose", nameEn: "Idgham with Ghunnah", nameAr: "إدغام بغنة", lesson: "/learn/noon-sakinah#idgham-with-ghunnah" },
  { id: "qalaqah", ink: "bounce", nameEn: "Qalqalah", nameAr: "قلقلة", lesson: "/learn/qalqalah" },
];

/** The text version in the same inks as the glyphs, and in only one of them where only one is asked for. */
export const textInksCss = (): string =>
  INKS.map((ink) => {
    const ids = RULES.flatMap((rule) => (rule.ink === ink ? [`.${rule.id}`] : []));
    // An example with two inks has a class like ink-silent_nose.
    const shown = `.ink-full,.ink-${ink},[class*="ink-${ink}_"],[class$="_${ink}"]`;
    return ids.length > 0 ? `.q-text-version:is(${shown}) :is(${ids.join()}){color:var(--letter-${ink})}` : "";
  }).join("");

const BY_ID = new Map(RULES.map((rule) => [rule.id, rule]));

export const ruleFor = (id: string): Rule | undefined => BY_ID.get(id);

/** Where an ink is taught when no name comes with it. A silent letter can be one of six rules. */
export const INK_LESSONS: Partial<Record<Ink, string>> = {
  hold2: "/learn/madd#madd-tabeeee",
  hold246: "/learn/madd#madd-arid",
  hold45: "/learn/madd#madd-muttasil",
  hold6: "/learn/madd#madd-lazim",
  nose: "/learn/ghunnah",
  heavy: "/learn/tafkheem-tarqeeq",
  bounce: "/learn/qalqalah",
};
