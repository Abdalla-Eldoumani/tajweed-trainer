import type { Recitation } from "./types";

// The ids, names and styles are the ones api.quran.com lists, taken on 2026-05-30.
export const RECITATIONS: Recitation[] = [
  { id: "1", nameEn: "AbdulBaset AbdulSamad", nameAr: "عبد الباسط عبد الصمد", style: "Mujawwad" },
  { id: "2", nameEn: "AbdulBaset AbdulSamad", nameAr: "عبد الباسط عبد الصمد", style: "Murattal" },
  { id: "3", nameEn: "Abdur-Rahman as-Sudais", nameAr: "عبدالرحمن السديس", style: null },
  { id: "4", nameEn: "Abu Bakr al-Shatri", nameAr: "أبو بكر الشاطرى", style: null },
  { id: "5", nameEn: "Hani ar-Rifai", nameAr: "هاني الرفاعي", style: null },
  { id: "6", nameEn: "Mahmoud Khalil Al-Husary", nameAr: "محمود خليل الحصري", style: null },
  { id: "7", nameEn: "Mishari Rashid al-`Afasy", nameAr: "مشاري راشد العفاسي", style: null },
  { id: "8", nameEn: "Mohamed Siddiq al-Minshawi", nameAr: "محمد صديق المنشاوي", style: "Mujawwad" },
  { id: "9", nameEn: "Mohamed Siddiq al-Minshawi", nameAr: "محمد صديق المنشاوي", style: "Murattal" },
  { id: "10", nameEn: "Sa`ud ash-Shuraym", nameAr: "سعود الشريم", style: null },
  { id: "11", nameEn: "Mohamed al-Tablawi", nameAr: "محمد الطبلاوي", style: null },
  { id: "12", nameEn: "Mahmoud Khalil Al-Husary", nameAr: "محمود خليل الحصري", style: "Muallim" },
  // These come from everyayah.com, which gives no style. The Arabic names are from mp3quran.net.
  { id: "ea-ghamdi", nameEn: "Saad al-Ghamdi", nameAr: "سعد الغامدي", style: null },
  { id: "ea-muaiqly", nameEn: "Maher al-Muaiqly", nameAr: "ماهر المعيقلي", style: null },
  { id: "ea-ayyoub", nameEn: "Muhammad Ayyoub", nameAr: "محمد أيوب", style: null },
  { id: "ea-hudhaifi", nameEn: "Ali al-Hudhaifi", nameAr: "علي بن عبدالرحمن الحذيفي", style: null },
  { id: "ea-basfar", nameEn: "Abdullah Basfar", nameAr: "عبدالله بصفر", style: null },
  { id: "ea-dossari", nameEn: "Yasser al-Dossari", nameAr: "ياسر الدوسري", style: null },
  // Ayman Suwaid, Aziz Alili and Muhsin al-Qasim aren't on mp3quran.net, so their English names
  // stand in until somebody gives the Arabic.
  { id: "ea-abdullah-matroud", nameEn: "Abdullah Matroud", nameAr: "عبدالله المطرود", style: null },
  { id: "ea-ahmed-al-ajmi", nameEn: "Ahmed al-Ajmi", nameAr: "أحمد بن علي العجمي", style: null },
  { id: "ea-ahmed-nuaina", nameEn: "Ahmed Nuaina", nameAr: "أحمد نعينع", style: null },
  { id: "ea-akram-al-alaqimy", nameEn: "Akram al-Alaqimy", nameAr: "أكرم العلاقمي", style: null },
  { id: "ea-ali-hajjaj-al-suesy", nameEn: "Ali Hajjaj al-Suesy", nameAr: "علي حجاج السويسي", style: null },
  { id: "ea-ali-jaber", nameEn: "Ali Jaber", nameAr: "علي جابر", style: null },
  { id: "ea-ayman-suwaid", nameEn: "Ayman Suwaid", nameAr: "Ayman Suwaid", style: null },
  { id: "ea-aziz-alili", nameEn: "Aziz Alili", nameAr: "Aziz Alili", style: null },
  { id: "ea-fares-abbad", nameEn: "Fares Abbad", nameAr: "فارس عباد", style: null },
  { id: "ea-husary-mujawwad", nameEn: "Mahmoud Khalil Al-Husary", nameAr: "محمود خليل الحصري", style: "Mujawwad" },
  { id: "ea-ibrahim-al-akhdar", nameEn: "Ibrahim al-Akhdar", nameAr: "إبراهيم الأخضر", style: null },
  { id: "ea-khalid-al-qahtani", nameEn: "Khalid al-Qahtani", nameAr: "خالد القحطاني", style: null },
  { id: "ea-khalifa-al-tunaiji", nameEn: "Khalifa al-Tunaiji", nameAr: "خليفة الطنيجي", style: null },
  { id: "ea-mahmoud-ali-al-banna", nameEn: "Mahmoud Ali al-Banna", nameAr: "محمود علي البنا", style: null },
  { id: "ea-muhammad-abdul-kareem", nameEn: "Muhammad Abdul Kareem", nameAr: "محمد عبدالكريم", style: null },
  { id: "ea-muhammad-jibreel", nameEn: "Muhammad Jibreel", nameAr: "محمد جبريل", style: null },
  { id: "ea-muhsin-al-qasim", nameEn: "Muhsin al-Qasim", nameAr: "Muhsin al-Qasim", style: null },
  { id: "ea-nabil-ar-rifai", nameEn: "Nabil ar-Rifai", nameAr: "نبيل الرفاعي", style: null },
  { id: "ea-nasser-al-qatami", nameEn: "Nasser al-Qatami", nameAr: "ناصر القطامي", style: null },
  { id: "ea-sahl-yaseen", nameEn: "Sahl Yaseen", nameAr: "سهل ياسين", style: null },
  { id: "ea-salah-bukhatir", nameEn: "Salah Bukhatir", nameAr: "صلاح بو خاطر", style: null },
  { id: "ea-salah-al-budair", nameEn: "Salah al-Budair", nameAr: "صلاح البدير", style: null },
  { id: "ea-yaser-salamah", nameEn: "Yaser Salamah", nameAr: "ياسر سلامة", style: null },
];

// A verse is at data/<folder>/<surah><ayah>.mp3, both padded to three digits.
export const EVERYAYAH_FOLDER: Record<string, string> = {
  "ea-ghamdi": "Ghamadi_40kbps",
  "ea-muaiqly": "MaherAlMuaiqly128kbps",
  "ea-ayyoub": "Muhammad_Ayyoub_128kbps",
  "ea-hudhaifi": "Hudhaify_128kbps",
  "ea-basfar": "Abdullah_Basfar_192kbps",
  "ea-dossari": "Yasser_Ad-Dussary_128kbps",
  "ea-abdullah-matroud": "Abdullah_Matroud_128kbps",
  "ea-ahmed-al-ajmi": "Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net",
  "ea-ahmed-nuaina": "Ahmed_Neana_128kbps",
  "ea-akram-al-alaqimy": "Akram_AlAlaqimy_128kbps",
  "ea-ali-hajjaj-al-suesy": "Ali_Hajjaj_AlSuesy_128kbps",
  "ea-ali-jaber": "Ali_Jaber_64kbps",
  "ea-ayman-suwaid": "Ayman_Sowaid_64kbps",
  "ea-aziz-alili": "aziz_alili_128kbps",
  "ea-fares-abbad": "Fares_Abbad_64kbps",
  "ea-husary-mujawwad": "Husary_128kbps_Mujawwad",
  "ea-ibrahim-al-akhdar": "Ibrahim_Akhdar_32kbps",
  "ea-khalid-al-qahtani": "Khaalid_Abdullaah_al-Qahtaanee_192kbps",
  "ea-khalifa-al-tunaiji": "Khalefa_Al_Tunaiji_64kbps",
  "ea-mahmoud-ali-al-banna": "mahmoud_ali_al_banna_32kbps",
  "ea-muhammad-abdul-kareem": "Muhammad_AbdulKareem_128kbps",
  "ea-muhammad-jibreel": "Muhammad_Jibreel_128kbps",
  "ea-muhsin-al-qasim": "Muhsin_Al_Qasim_192kbps",
  "ea-nabil-ar-rifai": "Nabil_Rifa3i_48kbps",
  "ea-nasser-al-qatami": "Nasser_Alqatami_128kbps",
  "ea-sahl-yaseen": "Sahl_Yassin_128kbps",
  "ea-salah-bukhatir": "Salaah_AbdulRahman_Bukhatir_128kbps",
  "ea-salah-al-budair": "Salah_Al_Budair_128kbps",
  "ea-yaser-salamah": "Yaser_Salamah_128kbps",
};

// Recordings that nobody should hear under the verse they're named for, as [reciter, surah, first verse, last
// verse]. They were heard by a speech model on 2026-12-27 and compared with the text, except where it says so.
// wrong-recordings.fixture.json has what each of those holds, and a test keeps this list as long as that one.
export const BAD_RECORDINGS: [reciter: string, surah: number, first: number, last: number][] = [
  // The verse, and then all or part of the one after it. Or the one before it first.
  ["ea-muaiqly", 2, 258, 258],
  ["ea-muaiqly", 7, 199, 199],
  ["ea-muaiqly", 8, 41, 41],
  ["ea-muaiqly", 21, 70, 70],
  ["ea-muaiqly", 22, 46, 46],
  ["ea-muaiqly", 35, 4, 4],
  ["ea-muaiqly", 44, 50, 50],
  ["ea-muaiqly", 56, 80, 80],
  ["ea-ali-hajjaj-al-suesy", 69, 45, 45],
  ["ea-ayman-suwaid", 50, 25, 25],
  ["ea-muhammad-abdul-kareem", 68, 17, 17],
  ["ea-muhammad-abdul-kareem", 70, 7, 7],
  ["8", 16, 73, 73],
  ["8", 26, 207, 207],
  ["11", 21, 71, 71],
  // Another verse, most often the next one.
  ["ea-ahmed-nuaina", 18, 61, 63],
  ["ea-fares-abbad", 7, 7, 7],
  ["ea-khalid-al-qahtani", 5, 72, 73],
  ["ea-khalifa-al-tunaiji", 13, 1, 5],
  ["ea-khalifa-al-tunaiji", 14, 1, 50],
  ["ea-khalifa-al-tunaiji", 34, 47, 50],
  ["ea-mahmoud-ali-al-banna", 12, 63, 67],
  ["ea-yaser-salamah", 4, 167, 168],
  // Cut short, with gaps, or with nothing on it.
  ["ea-ahmed-al-ajmi", 50, 9, 10],
  ["ea-aziz-alili", 4, 17, 17],
  ["ea-aziz-alili", 4, 83, 84],
  ["ea-aziz-alili", 4, 90, 90],
  ["ea-fares-abbad", 75, 40, 40],
  ["ea-muhammad-jibreel", 3, 38, 38],
  ["ea-salah-bukhatir", 2, 74, 74],
  // Every word was heard, but everyayah.com lists them as damaged. Somebody has to listen first.
  ["ea-aziz-alili", 4, 80, 82],
  // Not on the site at all.
  ["ea-nabil-ar-rifai", 27, 93, 93],
  ["ea-nabil-ar-rifai", 41, 51, 51],
  ["ea-nabil-ar-rifai", 72, 23, 23],
  ["ea-nabil-ar-rifai", 74, 56, 56],
  ["ea-nabil-ar-rifai", 102, 8, 8],
];

export const hasGoodRecording = (surah: number, ayah: number, reciter: string): boolean =>
  !BAD_RECORDINGS.some(([own, inSurah, first, last]) => own === reciter && inSurah === surah && ayah >= first && ayah <= last);

/** Who reads a verse: the reciter, or the default one where he has no good recording of it. */
export const voiceFor = (surah: number, ayah: number, reciter: string): string => (hasGoodRecording(surah, ayah, reciter) ? reciter : DEFAULT_RECITER_ID);

export function isEveryAyahReciter(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(EVERYAYAH_FOLDER, id);
}

// Al-Husary's teaching recitation, which is slow and clear.
export const DEFAULT_RECITER_ID = "12";

const BY_ID = new Map(RECITATIONS.map((r) => [r.id, r]));

// Ids from alquran.cloud, which older saved settings still hold.
const LEGACY_ALIASES: Record<string, string> = {
  husary: "12",
  "ar.husary": "12",
  alafasy: "7",
  "ar.alafasy": "7",
};

export function getRecitation(id: string): Recitation | undefined {
  return BY_ID.get(id);
}

const STYLES_AR: Record<string, string> = { Mujawwad: "مجوّد", Murattal: "مرتّل", Muallim: "المصحف المعلّم" };

/** A reciter's name, with the style of the recording where he has more than one. The API writes an ayn as a backtick. */
export function reciterName({ nameEn, nameAr, style }: Recitation, isAr: boolean): string {
  const english = nameEn.replace(/`/g, "\u2018");
  if (!style) return isAr ? nameAr : english;
  return isAr ? `${nameAr}، ${STYLES_AR[style] ?? style}` : `${english}, ${style}`;
}

export function normalizeReciterId(value: unknown): string {
  if (typeof value === "string") {
    if (BY_ID.has(value)) return value;
    const legacy = LEGACY_ALIASES[value];
    if (legacy && BY_ID.has(legacy)) return legacy;
  }
  return DEFAULT_RECITER_ID;
}

// Null for an unknown id, so a setting nobody chose stays unset.
export function resolveReciterIdOrNull(value: unknown): string | null {
  if (typeof value === "string") {
    if (BY_ID.has(value)) return value;
    const legacy = LEGACY_ALIASES[value];
    if (legacy && BY_ID.has(legacy)) return legacy;
  }
  return null;
}

export type ReciterStyleGroup = "mujawwad" | "murattal";

export function styleGroup(r: Recitation): ReciterStyleGroup {
  return r.style === "Mujawwad" ? "mujawwad" : "murattal";
}
