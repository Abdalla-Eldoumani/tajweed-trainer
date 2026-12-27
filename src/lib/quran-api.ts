import type {
  QuranApiResponse,
  QuranApiVerse,
  MushafPageData,
  SurahHeader,
  VerseTajweed,
  RevelationPlace,
  VerseWord,
  TranslationResource,
  TafsirResource,
} from "./types";
import surahIndex from "@/data/content/surah-index.json";
import { colourVerse, verseText } from "./coloured-verse";
import { sanitizeTafsirHtml } from "./sanitize";
import { toSafeAudioUrl } from "./media-url";
import { clampSurah, isValidResourceId, isValidVerseKey, sanitizeSearchQuery } from "./validate";
import { splitWords } from "./verse-words";

const BASE_URL = "https://api.quran.com/api/v4";
// Word-by-word audio clips are served from the Quran.com audio CDN as relative
// paths; absolute/protocol-relative forms are accepted only on allowlisted hosts.
const WORD_AUDIO_CDN = "https://audio.qurancdn.com/";
const cache = new Map<string, { data: unknown; timestamp: number }>();
// In-flight requests keyed by url, so concurrent callers for the same resource
// (e.g. the player warming the next ayah while the current one loads) share one
// request instead of issuing duplicates.
const inflight = new Map<string, Promise<unknown>>();
const CACHE_TTL = 15 * 60 * 1000; // 15 minutes
const LONG_CACHE_TTL = 7 * 24 * 60 * 60 * 1000; // 7 days for chapter metadata

async function fetchWithRetry(url: string, retries = 2, delay = 1000): Promise<Response> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url);
      if (response.ok) return response;

      // Don't retry client errors (4xx)
      if (response.status >= 400 && response.status < 500) {
        throw new Error(`Quran API error: ${response.status} ${response.statusText}`);
      }

      // Server error, retry with backoff
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, delay * Math.pow(2, attempt)));
        continue;
      }
      throw new Error(`Quran API error: ${response.status} ${response.statusText}`);
    } catch (err) {
      if (attempt < retries && err instanceof TypeError) {
        // Network error, retry with backoff
        await new Promise((r) => setTimeout(r, delay * Math.pow(2, attempt)));
        continue;
      }
      throw err;
    }
  }
  throw new Error("Quran API: max retries exceeded");
}

async function fetchWithCache<T>(url: string, ttl = CACHE_TTL): Promise<T> {
  const cached = cache.get(url);
  if (cached && Date.now() - cached.timestamp < ttl) {
    return cached.data as T;
  }

  const pending = inflight.get(url);
  if (pending) return pending as Promise<T>;

  const request = (async () => {
    try {
      const response = await fetchWithRetry(url);
      const data = await response.json();
      cache.set(url, { data, timestamp: Date.now() });
      return data;
    } finally {
      // Clear the in-flight entry whether it resolved or threw, so a failed
      // fetch doesn't poison later retries.
      inflight.delete(url);
    }
  })();

  inflight.set(url, request);
  return request as Promise<T>;
}

// The mushaf's letters with the colours on them. See coloured-verse.ts for why it takes both fields.
function colouredText(v: QuranApiVerse): string {
  return v.text_uthmani ? colourVerse(v.text_uthmani, v.text_uthmani_tajweed) : v.text_uthmani_tajweed;
}

/** One verse's letters with the colours on them. */
export async function getTajweedVerse(verseKey: string): Promise<string> {
  if (!isValidVerseKey(verseKey)) throw new Error(`Not a verse: ${verseKey}`);
  const { verse } = await fetchWithCache<{ verse: QuranApiVerse }>(`${BASE_URL}/verses/by_key/${verseKey}?words=false&fields=text_uthmani,text_uthmani_tajweed`);
  return colouredText(verse);
}

export async function getTajweedSurah(surah: number): Promise<{ verseKey: string; tajweedHtml: string }[]> {
  const url = `${BASE_URL}/verses/by_chapter/${surah}?words=false&fields=text_uthmani,text_uthmani_tajweed&per_page=286`;
  const data = await fetchWithCache<QuranApiResponse>(url);
  return data.verses.map((v) => ({
    verseKey: v.verse_key,
    tajweedHtml: colouredText(v),
  }));
}

const BUNDLED_SURAH_INDEX = surahIndex as SurahHeader[];

export function getBundledChaptersIndex(): SurahHeader[] {
  return BUNDLED_SURAH_INDEX;
}

interface ChaptersApiResponse {
  chapters: Array<{
    id: number;
    name_simple: string;
    name_arabic: string;
    verses_count: number;
    pages: [number, number];
    bismillah_pre: boolean;
    revelation_place: string;
  }>;
}

export async function getChaptersIndex(): Promise<SurahHeader[]> {
  try {
    const data = await fetchWithCache<ChaptersApiResponse>(
      `${BASE_URL}/chapters`,
      LONG_CACHE_TTL,
    );
    if (!data.chapters || data.chapters.length !== 114) {
      return BUNDLED_SURAH_INDEX;
    }
    return data.chapters.map((c) => ({
      number: c.id,
      nameSimple: c.name_simple,
      nameArabic: c.name_arabic,
      versesCount: c.verses_count,
      pages: c.pages,
      bismillahPre: c.bismillah_pre,
      revelationPlace: (c.revelation_place === "madinah" ? "madinah" : "makkah") as RevelationPlace,
    }));
  } catch {
    return BUNDLED_SURAH_INDEX;
  }
}

function parseVerseKey(verseKey: string): { surah: number; ayah: number } {
  const [s, a] = verseKey.split(":").map(Number);
  return { surah: s, ayah: a };
}

async function versesByApiPage(page: number): Promise<VerseTajweed[]> {
  const url = `${BASE_URL}/verses/by_page/${page}?words=false&fields=text_uthmani,text_uthmani_tajweed,page_number,juz_number&per_page=50`;
  const data = await fetchWithCache<QuranApiResponse>(url);
  return data.verses.map((v: QuranApiVerse) => ({
    verseKey: v.verse_key,
    ...parseVerseKey(v.verse_key),
    tajweedHtml: colouredText(v),
    juzNumber: v.juz_number ?? 0,
  }));
}

/**
 * The verses of a page. `keys` are the ones the page fonts have on it. The API goes by an older printing, and on
 * 25 pages it has some of them on the page before or after.
 */
export async function getTajweedPage(pageNumber: number, keys: readonly string[]): Promise<MushafPageData> {
  if (pageNumber < 1 || pageNumber > 604) {
    throw new Error(`Invalid Mushaf page number: ${pageNumber}`);
  }
  const found = new Map<string, VerseTajweed>();
  for (const page of [pageNumber, pageNumber - 1, pageNumber + 1]) {
    if (page < 1 || page > 604 || keys.every((key) => found.has(key))) continue;
    for (const verse of await versesByApiPage(page)) found.set(verse.verseKey, verse);
  }
  const verses = keys.map((key) => {
    const verse = found.get(key);
    if (!verse) throw new Error(`Quran API: ${key} isn't near page ${pageNumber}`);
    return verse;
  });

  // A surah "starts on this page" when its first ayah appears here.
  const surahsOnPage = verses.flatMap(({ surah, ayah }) => (ayah === 1 ? BUNDLED_SURAH_INDEX.filter((s) => s.number === surah) : []));
  return { pageNumber, juzNumber: verses[0]?.juzNumber ?? 0, verses, surahsOnPage };
}

export function getStartPageForSurah(surahNumber: number): number {
  const meta = BUNDLED_SURAH_INDEX.find((s) => s.number === surahNumber);
  return meta?.pages[0] ?? 1;
}

// --- What a verse means -----------------------------------------------------
// Translations and tafsir come from the API as HTML and go through the sanitizer before anything draws them.

/** One verse's translation, or null when the API has none. */
export async function getTranslation(verseKey: string, translationId: number): Promise<string | null> {
  if (!isValidVerseKey(verseKey) || !isValidResourceId(translationId)) return null;
  const data = await fetchWithCache<{ verse?: { translations?: { text?: string }[] } }>(
    `${BASE_URL}/verses/by_key/${verseKey}?translations=${translationId}`,
  );
  const text = data.verse?.translations?.[0]?.text;
  return typeof text === "string" ? sanitizeTafsirHtml(text) : null;
}

/** The tafsir of a verse, or of the few verses it's written for together. Null when there's none. */
export async function getTafsir(verseKey: string, tafsirId: number): Promise<string | null> {
  if (!isValidVerseKey(verseKey) || !isValidResourceId(tafsirId)) return null;
  const data = await fetchWithCache<{ tafsir?: { text?: string } }>(`${BASE_URL}/tafsirs/${tafsirId}/by_ayah/${verseKey}`);
  return data.tafsir?.text ? sanitizeTafsirHtml(data.tafsir.text) : null;
}

// One raw word from the by_chapter (words=true) response. char_type_name is
// "word" for a real word and "end" for the trailing ayah-number pseudo-word the
// API appends to every verse (e.g. 112:1 returns 4 real words + a fifth "end"
// word whose text is the Arabic-Indic ayah number). That marker is dropped
// before mapping to VerseWord.
interface RawVerseWord {
  position?: number;
  text_uthmani?: string;
  transliteration?: { text?: string | null } | null;
  translation?: { text?: string | null } | null;
  audio_url?: string | null;
  char_type_name?: string | null;
}

interface WordsApiResponse {
  verses: Array<{
    verse_key: string;
    text_uthmani?: string;
    words?: RawVerseWord[];
  }>;
}

function toWordAudioUrl(path: string | null | undefined): string | null {
  return toSafeAudioUrl(path, WORD_AUDIO_CDN);
}

// Map one verse's raw words to VerseWord[], dropping the trailing ayah-number
// pseudo-word (char_type_name === "end") the API appends so only REAL words
// remain. Positions are re-indexed 1..N over the survivors so the real-word
// count aligns with the tajweed visual-word grouping and the reciter's word
// segments (without this, canAlign is always false and the segment drill loses
// its color). Pure: no fetch, no storage — the network wrapper is coverage-
// excluded and tests this half by direct import.
//
// The letters come from the verse. The API's word list writes every other tanween
// with a small meem beside it, which our font draws as the sign of iqlab, and it
// misspells a few words (11:13, 80:25).
export function toRealVerseWords(rawWords: RawVerseWord[], verse?: string): VerseWord[] {
  const real = rawWords.filter((w) => w.char_type_name !== "end");
  const spelt = verse
    ? splitWords(verseText(verse)).filter((w) => w.spoken !== null).map((w) => w.html.replace(/\u200c/g, ""))
    : [];
  return real.map((w, i) => ({
    position: i + 1,
    textUthmani: spelt.length === real.length ? spelt[i] : typeof w.text_uthmani === "string" ? w.text_uthmani : "",
    transliteration: w.transliteration?.text ?? null,
    translation: w.translation?.text ?? null,
    audioUrl: toWordAudioUrl(w.audio_url),
  }));
}

// verse_key -> ordered REAL words with per-word transliteration, gloss and audio
// URL. The ayah-number "end" marker the API appends is filtered out by
// toRealVerseWords so the word count matches the visual grouping.
export async function getWordsForChapter(surah: number): Promise<Record<string, VerseWord[]>> {
  const url = `${BASE_URL}/verses/by_chapter/${clampSurah(surah)}?words=true&word_fields=text_uthmani,transliteration,char_type_name&fields=text_uthmani&per_page=286`;
  const data = await fetchWithCache<WordsApiResponse>(url);
  const out: Record<string, VerseWord[]> = {};
  for (const v of data.verses ?? []) {
    out[v.verse_key] = toRealVerseWords(v.words ?? [], v.text_uthmani);
  }
  return out;
}

/** The words of one verse, with how each one sounds and what it means. */
export async function getWordsForVerse(verseKey: string): Promise<VerseWord[]> {
  if (!isValidVerseKey(verseKey)) return [];
  const url = `${BASE_URL}/verses/by_key/${verseKey}?words=true&word_fields=text_uthmani&fields=text_uthmani`;
  const { verse } = await fetchWithCache<{ verse?: WordsApiResponse["verses"][number] }>(url);
  return toRealVerseWords(verse?.words ?? [], verse?.text_uthmani);
}

interface ApiResource {
  id: number;
  name: string;
  author_name?: string;
  language_name?: string;
  translated_name?: { name?: string };
}

interface ResourceApiResponse {
  translations?: ApiResource[];
  tafsirs?: ApiResource[];
}

function mapResource(t: ApiResource): TranslationResource {
  // One of the names is stretched out letter by letter, and some end in a mark for the direction of the text.
  const name = (t.translated_name?.name ?? t.name).replace(/[\u0640\u200e]/g, "");
  return { id: t.id, name, authorName: t.author_name ?? "", languageName: t.language_name ?? "" };
}

export async function getResourceTranslations(): Promise<TranslationResource[]> {
  const data = await fetchWithCache<ResourceApiResponse>(`${BASE_URL}/resources/translations`, LONG_CACHE_TTL);
  return (data.translations ?? []).map(mapResource);
}

export async function getResourceTafsirs(): Promise<TafsirResource[]> {
  // In this language the Arabic ones have their Arabic names, and the English ones keep theirs.
  const data = await fetchWithCache<ResourceApiResponse>(`${BASE_URL}/resources/tafsirs?language=ar`, LONG_CACHE_TTL);
  return (data.tafsirs ?? []).map(mapResource);
}

// --- Full-text verse search -------------------------------------------------

export interface VerseSearchResult {
  verseKey: string;
  /** The translation, with the words that were found in <em>. Empty when they were found in the Arabic. */
  text: string;
}

interface SearchApiResponse {
  search?: {
    total_results?: number;
    results?: Array<{ verse_key: string; translations?: Array<{ text?: string }> }>;
  };
}

/** Verses with these words in them, in Arabic or in a translation, twenty at a time. */
export async function searchVerses(query: string, translationId = 20, page = 1): Promise<{ verses: VerseSearchResult[]; total: number }> {
  const q = sanitizeSearchQuery(query);
  if (q.length < 2) return { verses: [], total: 0 };
  const tid = isValidResourceId(translationId) ? translationId : 20;
  const { search } = await fetchWithCache<SearchApiResponse>(`${BASE_URL}/search?q=${encodeURIComponent(q)}&size=20&page=${page}&translations=${tid}`);
  return {
    verses: (search?.results ?? []).map((r) => ({ verseKey: r.verse_key, text: r.translations?.[0]?.text ?? "" })).filter((r) => isValidVerseKey(r.verseKey)),
    total: search?.total_results ?? 0,
  };
}
