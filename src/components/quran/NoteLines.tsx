"use client";

import { useEffect, useLayoutEffect, useMemo, useState, type CSSProperties, type RefObject } from "react";
import type { PlacedNote } from "@/lib/verse-layout";
import { cn } from "@/lib/utils";

interface NoteLinesProps {
  notes: readonly PlacedNote[];
  /** Size of the notes' letters, in px. */
  size: number;
  /** The word being recited. */
  lit?: number | null;
  /** Draws each line down from its letter, once. */
  drop?: boolean;
}

/** The notes of one line, each joined to its letter by a thin line. */
export function NoteLines({ notes, size, lit = null, drop = false }: NoteLinesProps) {
  return notes.map((note, i) => (
    <span
      key={i}
      aria-hidden="true"
      className={cn("q-note", drop && "q-drop")}
      data-lit={note.word === lit || undefined}
      style={
        {
          "--note": note.parts[0].ink === "plain" ? "var(--ink)" : `var(--note-${note.parts[0].ink})`,
          "--turn": drop ? note.word : undefined,
          fontSize: `${size}px`,
        } as CSSProperties
      }
    >
      {note.lines.map(({ x, from }, k) => (
        <i key={k} style={{ left: `${x}px`, top: `${from}px`, height: `${Math.max(0, note.top - 2 - from)}px` }} />
      ))}
      {note.lines.length > 1 && <Bar xs={note.lines.map(({ x }) => x)} top={note.top - 2} />}
      <b dir="auto" style={{ left: `${note.left}px`, top: `${note.top}px` }}>
        {note.text}
      </b>
    </span>
  ));
}

/** Joins the lines of letters that share a note, like the beam over a group of notes. */
function Bar({ xs, top }: { xs: number[]; top: number }) {
  const left = Math.min(...xs);
  return <i style={{ left: `${left}px`, top: `${top}px`, width: `${Math.max(...xs) - left + 1}px`, height: "1px" }} />;
}

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Widths in the notes' own font, measured again once that font has loaded. */
export function useMeasure(root: RefObject<HTMLElement | null>, noteSize: number): (text: string) => number {
  const [font, setFont] = useState<string | null>(null);
  useIsomorphicLayoutEffect(() => {
    if (!root.current) return;
    const own = `500 ${noteSize}px ${getComputedStyle(root.current).fontFamily}`;
    let alive = true;
    const done = () => alive && setFont(own);
    // Usually it's here already, and then nothing is ever laid out by a guess.
    if (!document.fonts?.load || document.fonts.check(own, "2 م")) done();
    else document.fonts.load(own, "2 م").then(done, done);
    return () => {
      alive = false;
    };
  }, [root, noteSize]);

  return useMemo(() => {
    const context = font ? document.createElement("canvas").getContext("2d") : null;
    if (context && font) context.font = font;
    // Good enough for the frame before the font is known.
    return (text: string) => (context ? context.measureText(text).width : text.length * noteSize * 0.35);
  }, [font, noteSize]);
}
