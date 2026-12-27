import { toArabicIndic } from "./utils";

/** The counts in a value from the lessons, which write them as 2, "4-5", "2, 4, or 6" or "2/4/6". */
export const beatsOf = (value: number | string): number[] => (String(value).match(/\d+/g) ?? []).map(Number);

function list(numbers: string[], or: string, comma: string): string {
  if (numbers.length < 2) return numbers.join("");
  return `${numbers.slice(0, -1).join(comma)}${or}${numbers.at(-1)}`;
}

/** "4 or 5 beats". Arabic has its own word for two of something. */
export function beatsPhrase(beats: number[], isAr: boolean): string {
  if (!isAr) return `${list(beats.map(String), " or ", ", ")} ${beats.length === 1 && beats[0] === 1 ? "beat" : "beats"}`;
  const words = beats.map((n) => (n === 1 ? "حركة واحدة" : n === 2 ? "حركتان" : toArabicIndic(n)));
  const last = beats[beats.length - 1];
  return `${list(words, " أو ", " أو ")}${last > 2 ? " حركات" : ""}`;
}
