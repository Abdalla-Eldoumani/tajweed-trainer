import { ArabicText } from "@/components/ui/ArabicText";
import { TajweedText } from "@/components/ui/TajweedText";
import { splitWords } from "@/lib/verse-words";
import type { VerseWord } from "@/lib/types";

interface WordWindowProps {
  tajweedHtml: string;
  words: VerseWord[];
  start: number;
  end: number;
}

// The words from start to end. The others aren't in the page at all, so nothing
// gives away a word the learner hasn't reached.
export function WordWindow({ tajweedHtml, words, start, end }: WordWindowProps) {
  const coloured = splitWords(tajweedHtml).filter((w) => w.spoken !== null);
  const shown =
    coloured.length === words.length
      ? coloured.slice(start, end + 1).map((w) => w.html).join(" ")
      : "";
  return (
    <div className="rounded-xl border border-gold-light/30 bg-bg-subtle/30 p-4 text-center dark:border-gold-dark/20 dark:bg-bg-subtle-dark/30">
      {shown ? (
        <TajweedText tajweedHtml={shown} size="lg" className="block" />
      ) : (
        <ArabicText
          text={words.slice(start, end + 1).map((w) => w.textUthmani).join(" ")}
          quran
          size="lg"
          className="block"
        />
      )}
    </div>
  );
}
