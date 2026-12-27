import { afterEach, describe, it, expect, vi } from "vitest";
import { getTafsir, searchVerses, toRealVerseWords } from "@/lib/quran-api";

// The Quran.com by_key (words=true) response appends a trailing
// char_type_name:"end" pseudo-word carrying the ayah number (verified live:
// 112:1 -> 5 words, the 5th is end = "١"). toRealVerseWords must drop that marker
// and re-index positions 1..N over the surviving real words. The word TEXT in
// these fixtures is a synthetic placeholder ("w1".."w3"): the tests assert SHAPE
// (word count / marker removal / positions), never Quran content, so no verse
// text is authored here.

// The raw word shape as it arrives from the API before mapping. Structurally
// matches the (unexported) RawVerseWord the mapper accepts.
interface RawWord {
  position?: number;
  text_uthmani?: string;
  transliteration?: { text?: string | null } | null;
  translation?: { text?: string | null } | null;
  audio_url?: string | null;
  char_type_name?: string | null;
}

const realWord = (n: number): RawWord => ({
  position: n,
  text_uthmani: `w${n}`,
  transliteration: { text: `t${n}` },
  translation: { text: `g${n}` },
  audio_url: null,
  char_type_name: "word",
});

// The API's ayah-number marker: char_type_name "end", text is the Arabic-Indic
// ayah number ("١" for ayah 1). This is the pseudo-word the mapper filters out.
const endMarker = (position: number): RawWord => ({
  position,
  text_uthmani: "١",
  transliteration: null,
  translation: null,
  audio_url: null,
  char_type_name: "end",
});

describe("toRealVerseWords - drops the trailing ayah-end marker", () => {
  const raw112 = [realWord(1), realWord(2), realWord(3), realWord(4), endMarker(5)];

  it("112:1-shaped: 5 raw (4 word + 1 end) -> 4 real words", () => {
    expect(toRealVerseWords(raw112)).toHaveLength(4);
  });

  it('no surviving word carries the ayah-number text "١"', () => {
    expect(toRealVerseWords(raw112).some((w) => w.textUthmani === "١")).toBe(false);
  });

  it("re-indexes positions contiguously 1..N over the real words", () => {
    expect(toRealVerseWords(raw112).map((w) => w.position)).toEqual([1, 2, 3, 4]);
  });

  it("maps text, transliteration, translation and audio through unchanged", () => {
    const [w] = toRealVerseWords([realWord(1), endMarker(2)]);
    expect(w).toEqual({
      position: 1,
      textUthmani: "w1",
      transliteration: "t1",
      translation: "g1",
      audioUrl: null,
    });
  });
});

describe("toRealVerseWords - short verse and idempotence", () => {
  it("one real word (+ end marker) -> length 1, position 1", () => {
    const words = toRealVerseWords([realWord(1), endMarker(2)]);
    expect(words).toHaveLength(1);
    expect(words[0].position).toBe(1);
  });

  it("no end marker -> passes through in length, positions 1..N", () => {
    const words = toRealVerseWords([realWord(1), realWord(2), realWord(3)]);
    expect(words).toHaveLength(3);
    expect(words.map((w) => w.position)).toEqual([1, 2, 3]);
  });

  it("empty input -> empty output", () => {
    expect(toRealVerseWords([])).toEqual([]);
  });
});

describe("toRealVerseWords - spelling", () => {
  const raw = [realWord(1), realWord(2), endMarker(3)];

  it("spells the words the way the verse does", () => {
    const words = toRealVerseWords(raw, "alpha \u06d6 beta");
    expect(words.map((w) => w.textUthmani)).toEqual(["alpha\u06d6", "beta"]);
  });

  it("doesn't count a quarter sign as a word", () => {
    const words = toRealVerseWords(raw, "\u06de alpha beta");
    expect(words.map((w) => w.textUthmani)).toEqual(["alpha", "beta"]);
  });

  it("keeps the word list's own spelling when the counts differ", () => {
    const words = toRealVerseWords(raw, "alpha beta gamma");
    expect(words.map((w) => w.textUthmani)).toEqual(["w1", "w2"]);
  });
});

// live-data.test.ts asks the API itself.
const answer = (body: unknown) => {
  const fetched = vi.fn(async (_url: string) => new Response(JSON.stringify(body)));
  vi.stubGlobal("fetch", fetched);
  return fetched;
};
afterEach(() => vi.unstubAllGlobals());

describe("searchVerses", () => {
  it("asks for one page in the chosen translation, and says how many there are in all", async () => {
    const fetched = answer({ search: { total_results: 47, results: [{ verse_key: "1:3", translations: [{ text: "a <em>b</em>" }] }, { verse_key: "nowhere" }] } });
    expect(await searchVerses("mercy", 85, 2)).toEqual({ verses: [{ verseKey: "1:3", text: "a <em>b</em>" }], total: 47 });
    const asked = new URL(fetched.mock.calls[0][0]).searchParams;
    expect(Object.fromEntries(asked)).toEqual({ q: "mercy", size: "20", page: "2", translations: "85" });
  });

  it("doesn't ask for less than two letters, and finds nothing in an empty answer", async () => {
    const fetched = answer({});
    expect(await searchVerses("a")).toEqual({ verses: [], total: 0 });
    expect(fetched).not.toHaveBeenCalled();
    expect(await searchVerses("nothing at all")).toEqual({ verses: [], total: 0 });
  });
});

describe("getTafsir", () => {
  it("asks for the verse by its key", async () => {
    const fetched = answer({ tafsir: { text: "<p>Tafsir of the verse.</p>" } });
    expect(await getTafsir("2:255", 169)).toBe("<p>Tafsir of the verse.</p>");
    expect(fetched.mock.calls[0][0]).toBe("https://api.quran.com/api/v4/tafsirs/169/by_ayah/2:255");
  });

  it("says there's none when the answer is empty", async () => {
    answer({ tafsirs: [] });
    expect(await getTafsir("2:256", 169)).toBeNull();
  });

  it("asks for nothing without a real verse and a real tafsir", async () => {
    const fetched = answer({});
    expect(await getTafsir("2-255", 169)).toBeNull();
    expect(await getTafsir("2:255", 0)).toBeNull();
    expect(fetched).not.toHaveBeenCalled();
  });
});
