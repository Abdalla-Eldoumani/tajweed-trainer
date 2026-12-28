// Younes Souilass in the narration of Warsh, a file for each surah. It's kept apart from audio-api.ts, because
// everything that goes through there is Hafs, verse by verse.

const FILES = "https://cdn.mp3quran.net/audio/younes-souilass/r1/";

/** The surahs he recorded, as https://www.mp3quran.net/api/v3/reciters?reciter=264 lists them. */
export const YOUNES_SURAHS: readonly number[] = [
  1, 2, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29,
  30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 45, 46, 47, 48, 50, 51, 52, 53,
  54, 56, 57, 67, 71, 73, 76, 77, 78, 79, 80, 81, 82, 86, 89, 90, 91, 93, 95, 97, 112,
];

export const getYounesSurahUrl = (surah: number): string => `${FILES}${String(surah).padStart(3, "0")}.mp3`;
