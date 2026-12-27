"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { GlyphWord, InkedPart } from "@/lib/glyphs";
import type { Inking } from "@/lib/page-font";
import { useNoteText } from "@/lib/note-text";
import { layOutVerse } from "@/lib/verse-layout";
import { cn } from "@/lib/utils";
import { NoteLines, useMeasure } from "./NoteLines";
import { PageFont, usePageFonts } from "./PageFont";
import { useTextFit } from "./useTextFit";
import { Word } from "./Word";

interface NotedVerseProps {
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
  spread?: boolean;
  align?: "center" | "start";
  inking?: Inking;
  /** The word being recited. The others step back. */
  lit?: number | null;
  /** Draws each line down from its letter, once. */
  drop?: boolean;
  className?: string;
}

const NONE: number[] = [];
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
  spread = false,
  align = "center",
  inking = "full",
  lit = null,
  drop = false,
  className,
}: NotedVerseProps) {
  const root = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const near = useNear(root);
  const drawn = usePageFonts(near ? [page] : NONE);
  const noteText = useNoteText();
  const measure = useMeasure(root, noteSize);
  const filled = useTextFit(root, drawn, `${page} ${words.length} ${words[0]?.glyph} ${width}`);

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
      filled,
      noteFor:
        notes &&
        ((part, word) => {
          const says = notes(part, word);
          return says === true ? noteText(part) : says || null;
        }),
    });
  }, [words, width, min, max, noteSize, spread, align, measure, filled, notes, noteText]);

  return (
    <div ref={root} className={cn("q-verse", className)} data-reciting={lit !== null || undefined}>
      {near && <PageFont page={page} inkings={[inking]} />}
      {layout && (
        <div dir="rtl" lang="ar" style={{ fontSize: `${layout.size}px` }}>
          {layout.lines.map((line) => (
            <div key={line.start} className="q-line" style={{ height: `${line.height}px`, textAlign: align }}>
              {words.slice(line.start, line.start + line.words).map((word, i) => {
                const at = line.start + i;
                return (
                  <Word
                    key={at}
                    page={page}
                    word={word}
                    blank={!near}
                    text={texts?.[at]}
                    inking={inking}
                    markup={drawn === "text" ? (markup?.[at] ?? texts?.[at]) : null}
                    space={i > 0 ? line.space : 0}
                    data-lit={at === lit || undefined}
                  />
                );
              })}
              <NoteLines notes={line.notes} size={noteSize} lit={lit} drop={drop} />
            </div>
          ))}
        </div>
      )}
      {layout && notes && (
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

/** True once an element is within a screen or so of the window. A lesson has twenty fonts, and nobody needs them all at once. */
function useNear(root: React.RefObject<HTMLElement | null>): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!root.current || typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: "900px 0px" },
    );
    observer.observe(root.current);
    return () => observer.disconnect();
  }, [root]);
  return near;
}
