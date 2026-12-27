import type { HTMLAttributes } from "react";
import type { GlyphWord } from "@/lib/glyphs";
import { pageFamily, type Inking } from "@/lib/page-font";
import { drawn } from "@/lib/quran-text";
import { cn } from "@/lib/utils";

interface WordProps extends HTMLAttributes<HTMLSpanElement> {
  page: number;
  word: GlyphWord;
  /** The word itself, for screen readers, search and copying. The glyph is only a picture of it. */
  text?: string;
  inking?: Inking;
  /** Keeps the word's place without drawing it. */
  blank?: boolean;
  /** The word in coloured text, for when the font isn't here. */
  markup?: string | null;
  /** Space before the word, in em. */
  space?: number;
}

export function Word({ page, word, text, inking = "full", blank, markup, space = 0, className, style, ...rest }: WordProps) {
  return (
    <span
      className={cn("q-word", className)}
      style={{ width: `${word.width}em`, marginInlineStart: space ? `${space}em` : undefined, ...style }}
      {...rest}
    >
      {blank ? null : markup ? (
        <span aria-hidden="true" className={`q-text-version ink-${inking}`} dangerouslySetInnerHTML={{ __html: drawn(markup) }} />
      ) : (
        <span aria-hidden="true" className={`q-glyph ${pageFamily(page)} ink-${inking}`}>
          {word.glyph}
        </span>
      )}
      {text && <span className="q-text">{text} </span>}
    </span>
  );
}
