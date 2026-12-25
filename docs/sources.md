# Sources and attribution

This app stands on the work of others who have made authenticated Quranic text, recitation, and tajweed data freely available. This page records what it uses and credits each source. If you reuse this project, keep these credits and honor each source's own terms.

## Quranic text and tajweed coloring

- **Quran.com Foundation API v4** (`https://api.quran.com/api/v4`). The color-coded tajweed text comes from the `text_uthmani_tajweed` field (the Uthmani verse with `<tajweed class="...">` markup), rendered as-is and sanitized at the boundary, never altered. Chapter metadata, translations, tafsir, and word-by-word data also come from this API. Free, no key or account.
- **Bundled snapshots.** The color-coded HTML for the verses used in the lessons is snapshotted from the same API into `src/data/verse-snapshots.json`, so lessons render their coloring offline and the data stays fixed and reviewed.

## Recitation audio

- **Quran.com Foundation API v4** for per-ayah audio (`/recitations/{id}/by_ayah/{key}`). The returned paths resolve to the Quran.com audio CDNs (`verses.quran.com` and the `quranicaudio.com` mirrors).
- **EveryAyah** (`https://everyayah.com`) for most of the reciters, served as per-ayah files. Their file paths are built from the folders recorded in `src/lib/reciters.ts`.
- **Warsh narration (separate):** one per-surah recitation (Younes Souilass), behind a disclaimer on the surah index and served from `https://server16.mp3quran.net`. Kept apart from the Hafs roster and the per-verse player; the app's text and tajweed colouring are Hafs an Asim.

The full roster is in `src/lib/reciters.ts`; the default is Mahmoud Khalil Al-Husary in the mu'allim (teaching) style, slow and clear for learning.

## Tajweed color scheme

The tajweed letter colors are the "new" (mushaf) scheme from the **Quranic Universal Library (QUL)**, the open data project at `github.com/TarteelAI/quranic-universal-library` that also backs the Quran.com tajweed markup. The values are transcribed verbatim from QUL into `src/lib/tajweed-colors.ts` (the single source of truth), with dark-mode variants checked for contrast.

## Fonts

Arabic is set in **Amiri**, and Qur'an text in **Amiri Quran**. The interface uses Alegreya Sans. All three are under the SIL Open Font License and served from the site itself.

`src/fonts/small-alif.woff2` holds one letter of Amiri Quran. The Quran.com text writes some small alifs with a character that Amiri Quran doesn't have, and browsers drew an alif with a hamza in its place. This font draws the small alif there. The text isn't changed. `src/fonts/small-alif.py` builds it.

## Religious-content integrity

The app shows Qur'an text as its source gives it and never writes or changes any. [How the text is checked](../README.md#how-the-text-is-checked) is in the README.

## License

The application code is MIT licensed (see [LICENSE](../LICENSE)). That license covers this project's own source, not the Quranic text, recitation audio, or third-party data and fonts above, each of which remains under its own source's terms. If you reuse or redistribute, check those terms.
