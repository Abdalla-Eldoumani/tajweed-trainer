// Turns the audio paths that the Quran.com API sends into addresses the site may play. They come from the API and
// not from the reader, but nothing plays from an unexpected host, and nothing over plain http.

/** The same hosts as the media-src in next.config.mjs. The browser refuses the others. */
export const AUDIO_HOSTS = [
  "verses.quran.com",
  "*.quranicaudio.com",
  "audio.qurancdn.com",
  "everyayah.com",
  "cdn.mp3quran.net",
];

const isAllowedAudioHost = (hostname: string): boolean =>
  AUDIO_HOSTS.some((host) => (host.startsWith("*.") ? hostname.endsWith(host.slice(1)) : hostname === host));

// Resolve an API-provided path to an https URL on an allowlisted host, or null
// if it is empty or points anywhere unexpected. Relative paths are pinned to the
// trusted CDN base.
export function toSafeAudioUrl(path: string | null | undefined, cdnBase: string): string | null {
  if (typeof path !== "string" || path.length === 0) return null;

  // Absolute or protocol-relative: must resolve to an allowlisted https host.
  if (/^https?:\/\//i.test(path) || path.startsWith("//")) {
    const normalized = path.startsWith("//") ? `https:${path}` : path.replace(/^http:\/\//i, "https://");
    try {
      const u = new URL(normalized);
      return u.protocol === "https:" && isAllowedAudioHost(u.hostname) ? u.toString() : null;
    } catch {
      return null;
    }
  }

  // Relative path: pin to the trusted CDN base.
  return cdnBase + path.replace(/^\/+/, "");
}
