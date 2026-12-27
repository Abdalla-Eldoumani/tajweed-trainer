"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { GlyphWord, InkedPart } from "@/lib/glyphs";
import type { Inking } from "@/lib/page-font";
import { useNoteText } from "@/lib/note-text";
import { layOutVerse } from "@/lib/verse-layout";
import { cn } from "@/lib/utils";
import { PageFont, usePageFonts } from "./PageFont";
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
      noteFor:
        notes &&
        ((part, word) => {
          const says = notes(part, word);
          return says === true ? noteText(part) : says || null;
        }),
    });
  }, [words, width, min, max, noteSize, spread, align, measure, notes, noteText]);

  let order = 0;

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
              {line.notes.map((note, i) => (
                <span
                  key={i}
                  aria-hidden="true"
                  className={cn("q-note", drop && "q-drop")}
                  data-lit={note.word === lit || undefined}
                  style={
                    {
                      "--note": note.parts[0].ink === "plain" ? "var(--ink)" : `var(--note-${note.parts[0].ink})`,
                      "--turn": drop ? order++ : undefined,
                      fontSize: `${noteSize}px`,
                    } as CSSProperties
                  }
                >
                  {note.lines.map(({ x, from }) => (
                    <i key={x} style={{ left: `${x}px`, top: `${from}px`, height: `${Math.max(0, note.top - 2 - from)}px` }} />
                  ))}
                  {note.lines.length > 1 && <Bar xs={note.lines.map(({ x }) => x)} top={note.top - 2} />}
                  <b dir="auto" style={{ left: `${note.left}px`, top: `${note.top}px` }}>
                    {note.text}
                  </b>
                </span>
              ))}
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

/** Joins the lines of letters that share a note, like the beam over a group of notes. */
function Bar({ xs, top }: { xs: number[]; top: number }) {
  const left = Math.min(...xs);
  return <i style={{ left: `${left}px`, top: `${top}px`, width: `${Math.max(...xs) - left + 1}px`, height: "1px" }} />;
}

/** Widths in the notes' own font, measured again once that font has loaded. */
function useMeasure(root: React.RefObject<HTMLElement | null>, noteSize: number): (text: string) => number {
  const [font, setFont] = useState<string | null>(null);
  useEffect(() => {
    if (!root.current) return;
    const own = `500 ${noteSize}px ${getComputedStyle(root.current).fontFamily}`;
    let alive = true;
    const done = () => alive && setFont(own);
    if (document.fonts?.load) document.fonts.load(own, "2 م").then(done, done);
    else done();
    return () => {
      alive = false;
    };
  }, [root, noteSize]);

  return useMemo(() => {
    const context = font ? document.createElement("canvas").getContext("2d") : null;
    if (context && font) context.font = font;
    // Good enough for the frame before the font is known.
    return (text: string) => (context ? context.measureText(text).width : text.length * noteSize * 0.42);
  }, [font, noteSize]);
}
