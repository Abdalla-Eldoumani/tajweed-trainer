import type { ReciterId } from "./types";
import { DEFAULT_RECITER_ID, EVERYAYAH_FOLDER, hasGoodRecording, isEveryAyahReciter, normalizeReciterId } from "./reciters";
import { toSafeAudioUrl } from "./media-url";
import { clampSurah, clampAyah } from "./validate";

const QURAN_API = "https://api.quran.com/api/v4";
const AUDIO_CDN = "https://verses.quran.com/";

// EveryAyah has one file per verse at a fixed address, so 1:1 is 001001.mp3.
const EVERYAYAH_BASE = "https://everyayah.com/data/";

const audioCache = new Map<string, { url: string; timestamp: number }>();
const AUDIO_CACHE_TTL = 60 * 60 * 1000; // 1 hour

// [word, next word, start ms, end ms]. Some reciters have no timings.
export type WordSegment = [number, number, number, number];

const segmentCache = new Map<string, { segments: WordSegment[] | null; timestamp: number }>();

function pad3(n: number): string {
  return String(n).padStart(3, "0");
}

export function getAudioEndpoint(surah: number, ayah: number, reciter: ReciterId = DEFAULT_RECITER_ID): string {
  return `${QURAN_API}/recitations/${normalizeReciterId(reciter)}/by_ayah/${clampSurah(surah)}:${clampAyah(ayah)}`;
}

const getEveryAyahUrl = (folder: string, surah: number, ayah: number): string =>
  `${EVERYAYAH_BASE}${folder}/${pad3(clampSurah(surah))}${pad3(clampAyah(ayah))}.mp3`;

export interface Recording {
  url: string;
  /** Whose voice it is. */
  reciter: ReciterId;
}

/**
 * What to play for a verse. When the reciter has no good recording of it, the default reciter reads it instead,
 * and whoever plays it says so. Null when there's nothing to play at all.
 */
export async function fetchRecording(surah: number, ayah: number, reciter: ReciterId): Promise<Recording | null> {
  const chosen = normalizeReciterId(reciter);
  for (const voice of new Set([chosen, DEFAULT_RECITER_ID])) {
    const url = await fetchAudioUrl(surah, ayah, voice);
    if (url) return { url, reciter: voice };
  }
  return null;
}

// Null when the reciter has no usable recording of the verse, so nobody reads one verse and hears another. Throws
// when the lookup itself fails.
export async function fetchAudioUrl(
  surah: number,
  ayah: number,
  reciter: ReciterId = DEFAULT_RECITER_ID,
): Promise<string | null> {
  const id = normalizeReciterId(reciter);
  if (!hasGoodRecording(clampSurah(surah), clampAyah(ayah), id)) return null;
  if (isEveryAyahReciter(id)) return toSafeAudioUrl(getEveryAyahUrl(EVERYAYAH_FOLDER[id], surah, ayah), "");

  const cacheKey = `${surah}:${ayah}:${id}`;
  const cached = audioCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < AUDIO_CACHE_TTL) {
    return cached.url;
  }

  const response = await fetch(getAudioEndpoint(surah, ayah, id));
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Audio API error: ${response.status}`);
  }
  const data = await response.json();
  const path = data?.audio_files?.[0]?.url;
  if (typeof path !== "string" || path.length === 0) return null;
  const audioUrl = toSafeAudioUrl(path, AUDIO_CDN);
  if (!audioUrl) {
    throw new Error("Audio API returned a URL from an unexpected origin");
  }

  audioCache.set(cacheKey, { url: audioUrl, timestamp: Date.now() });
  return audioUrl;
}

// The word timings of a verse, or null when there are none. A failed request also gives null, and
// the verse plays without the highlight.
export async function fetchSegments(
  surah: number,
  ayah: number,
  reciter: ReciterId = DEFAULT_RECITER_ID,
): Promise<WordSegment[] | null> {
  const id = normalizeReciterId(reciter);
  if (isEveryAyahReciter(id) || !hasGoodRecording(clampSurah(surah), clampAyah(ayah), id)) return null;

  const cacheKey = `${surah}:${ayah}:${id}`;
  const cached = segmentCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < AUDIO_CACHE_TTL) {
    return cached.segments;
  }

  let segments: WordSegment[] | null = null;
  try {
    const url = `${QURAN_API}/verses/by_key/${clampSurah(surah)}:${clampAyah(ayah)}?audio=${encodeURIComponent(id)}`;
    const response = await fetch(url);
    if (response.ok) {
      const data = await response.json();
      const raw = data?.verse?.audio?.segments;
      if (Array.isArray(raw)) {
        const parsed = raw
          .filter((s: unknown) => Array.isArray(s) && s.length >= 4 && s.every((n) => typeof n === "number"))
          .map((s: number[]) => [s[0], s[1], s[2], s[3]] as WordSegment);
        if (parsed.length) segments = parsed;
      }
    }
  } catch {
    segments = null;
  }

  segmentCache.set(cacheKey, { segments, timestamp: Date.now() });
  return segments;
}

// The word being said at `ms`, or -1 between words.
export function activeWordIndex(segments: WordSegment[], ms: number): number {
  for (const [startWord, , startMs, endMs] of segments) {
    if (ms >= startMs && ms < endMs) return startWord;
  }
  return -1;
}
