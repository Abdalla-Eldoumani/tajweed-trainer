"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useNear } from "@/hooks/useNear";
import type { GlyphWord, InkedPart } from "@/lib/glyphs";
import type { Inking } from "@/lib/page-font";
import { useNoteText } from "@/lib/note-text";
import { layOutVerse } from "@/lib/verse-layout";
import { cn } from "@/lib/utils";
import { NoteLines, useMeasure } from "./NoteLines";
import { PageFont, usePageFonts } from "./PageFont";
import { useTextFit } from "./useTextFit";
import { Word } from "./Word";

export interface NotedVerseProps {
  page: number;
  words: readonly GlyphWord[];
  /** The words themselves, one for each glyph. */
  texts?: readonly string[];
  /** Coloured markup for each word, for when the font can't be had. */
  markup?: readonly string[];
  /** Smallest and largest letters, in px. */
  min: number;
  max: number;
  noteSize?: number;
  /** Which coloured parts get a note, or the note itself. None do without it. */
  notes?: (part: InkedPart, word: number) => boolean | string;
  /** Keeps the notes' room under the words and doesn't write them yet. */
  waiting?: boolean;
  /** The words from one place up to another, counted from 0, are only a line to say them on. */
  covered?: readonly [from: number, to: number];
  spread?: boolean;
  align?: "center" | "start";
  inking?: Inking;
  /** The verse a page opens with. Its font comes before the others. */
  first?: boolean;
  /** The word being recited. The others step back. */
  lit?: number | null;
  /** Draws each line down from its letter, once. */
  drop?: boolean;
  className?: string;
}

const NONE: number[] = [];
const NOTHING = [0, 0] as const;
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Words of the Qur'an as large as they fit, with what to do written under each coloured letter. */
export function NotedVerse({
  page,
  words,
  texts,
  markup,
  min,
  max,
  noteSize = 18,
  notes,
  waiting = false,
  covered = NOTHING,
  spread = false,
  align = "center",
  inking = "full",
  first = false,
  lit = null,
  drop = false,
  className,
}: NotedVerseProps) {
  const root = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const near = useNear(root) || first;
  const drawn = usePageFonts(near ? [page] : NONE, first);
  const noteText = useNoteText();
  const measure = useMeasure(root, noteSize);
  const places = useTextFit(root, drawn, `${page} ${words.length} ${words[0]?.glyph} ${width}`, words);

  useIsomorphicLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => setWidth(el.clientWidth);
    read();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const layout = useMemo(() => {
    if (width === 0) return null;
    return layOutVerse(words, {
      width,
      min,
      max,
      noteSize,
      spread,
      align,
      measure,
      places,
      noteFor:
        notes &&
        ((part, word) => {
          const says = notes(part, word);
          return says === true ? noteText(part) : says || null;
        }),
    });
  }, [words, width, min, max, noteSize, spread, align, measure, places, notes, noteText]);

  return (
    <div ref={root} className={cn("q-verse", className)} data-reciting={lit !== null || undefined}>
      {near && <PageFont page={page} inkings={[inking]} />}
      {layout && (
        <div dir="rtl" lang="ar" style={{ "--wide": width, fontSize: `${layout.size}px` } as CSSProperties}>
          {layout.lines.map((line) => (
            <div key={line.start} className="q-line" style={{ height: `${line.height}px`, textAlign: align }}>
              {words.slice(line.start, line.start + line.words).map((word, i) => {
                const at = line.start + i;
                const hidden = at >= covered[0] && at < covered[1];
                return (
                  <Word
                    key={at}
                    className={hidden ? "q-covered" : undefined}
                    page={page}
                    word={word}
                    blank={hidden}
                    text={hidden ? undefined : texts?.[at]}
                    inking={inking}
                    markup={drawn === "glyphs" ? null : (markup?.[at] ?? texts?.[at])}
                    waiting={drawn === "waiting"}
                    space={i > 0 ? line.space : 0}
                    data-lit={at === lit || undefined}
                  />
                );
              })}
              {!waiting && <NoteLines notes={line.notes} size={noteSize} lit={lit} drop={drop} />}
            </div>
          ))}
        </div>
      )}
      {layout && notes && !waiting && (
        <ul className="sr-only">
          {layout.lines.flatMap((line) =>
            line.notes.map((note, i) => (
              <li key={`${line.start}-${i}`}>
                <bdi lang="ar">{texts?.[note.word]}</bdi>: {note.text}
              </li>
            )),
          )}
        </ul>
      )}
    </div>
  );
}
