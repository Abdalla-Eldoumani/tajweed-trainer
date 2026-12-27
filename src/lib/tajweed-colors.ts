// The 17 classes api.quran.com puts on letters, over all 6,236 verses. `hex` is the colour the Quranic
// Universal Library gives each one, and the white theme uses it as it is. The other themes have their
// own shades in globals.css.

export type TajweedGroup =
  | "ghunnah-idgham"
  | "madd"
  | "qalqalah"
  | "ikhfa-iqlab"
  | "silent-laam";

export interface TajweedColor {
  cssClass: string;
  nameEn: string;
  nameAr: string;
  group: TajweedGroup;
  hex: string;
}

export const TAJWEED_COLORS: TajweedColor[] = [
  { cssClass: "ham_wasl", nameEn: "Hamzat al-Wasl", nameAr: "همزة الوصل", group: "silent-laam", hex: "#AAAAAA" },
  { cssClass: "slnt", nameEn: "Silent", nameAr: "حرف لا يُنطق", group: "silent-laam", hex: "#AAAAAA" },
  { cssClass: "laam_shamsiyah", nameEn: "Laam Shamsiyyah", nameAr: "لام شمسية", group: "silent-laam", hex: "#AAAAAA" },
  { cssClass: "idgham_mutajanisayn", nameEn: "Idgham Mutajanisayn", nameAr: "إدغام متجانسين", group: "ghunnah-idgham", hex: "#A1A1A1" },
  { cssClass: "idgham_mutaqaribayn", nameEn: "Idgham Mutaqaribayn", nameAr: "إدغام متقاربين", group: "ghunnah-idgham", hex: "#A1A1A1" },
  { cssClass: "ghunnah", nameEn: "Ghunnah", nameAr: "غُنّة", group: "ghunnah-idgham", hex: "#FF7E1E" },
  { cssClass: "madda_normal", nameEn: "Natural madd (2 beats)", nameAr: "مدّ طبيعي (حركتان)", group: "madd", hex: "#537FFF" },
  { cssClass: "madda_permissible", nameEn: "Madd when stopping (2, 4 or 6)", nameAr: "مدّ عارض للسكون أو لين (٢ أو ٤ أو ٦)", group: "madd", hex: "#F38E02" },
  { cssClass: "madda_necessary", nameEn: "Madd Lazim (6)", nameAr: "مدّ لازم (٦)", group: "madd", hex: "#A9045C" },
  { cssClass: "madda_obligatory", nameEn: "Madd before a Hamzah (4 or 5)", nameAr: "مدّ متصل أو منفصل (٤ أو ٥)", group: "madd", hex: "#F2007F" },
  { cssClass: "qalaqah", nameEn: "Qalqalah", nameAr: "قلقلة", group: "qalqalah", hex: "#009EE6" },
  { cssClass: "ikhafa", nameEn: "Ikhfa", nameAr: "إخفاء", group: "ikhfa-iqlab", hex: "#9400A8" },
  { cssClass: "ikhafa_shafawi", nameEn: "Ikhfa Shafawi", nameAr: "إخفاء شفوي", group: "ikhfa-iqlab", hex: "#D500B7" },
  { cssClass: "iqlab", nameEn: "Iqlab", nameAr: "إقلاب", group: "ikhfa-iqlab", hex: "#26BFFD" },
  { cssClass: "idgham_shafawi", nameEn: "Idgham Shafawi", nameAr: "إدغام شفوي", group: "ghunnah-idgham", hex: "#58B800" },
  { cssClass: "idgham_ghunnah", nameEn: "Idgham with Ghunnah", nameAr: "إدغام بغنة", group: "ghunnah-idgham", hex: "#169200" },
  { cssClass: "idgham_wo_ghunnah", nameEn: "Idgham without Ghunnah", nameAr: "إدغام بلا غنة", group: "ghunnah-idgham", hex: "#169200" },
];

const BY_CLASS = new Map(TAJWEED_COLORS.map((c) => [c.cssClass, c]));

export function getColorForClass(cssClass: string): TajweedColor | undefined {
  return BY_CLASS.get(cssClass);
}

// The rule's colour in whichever theme is on.
export function ruleColor(cssClass: string): string {
  return `var(--tajweed-${cssClass})`;
}

export const TAJWEED_GROUP_ORDER: TajweedGroup[] = [
  "ghunnah-idgham",
  "madd",
  "qalqalah",
  "ikhfa-iqlab",
  "silent-laam",
];
