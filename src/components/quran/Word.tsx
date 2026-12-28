import type { HTMLAttributes } from "react";
import type { GlyphWord } from "@/lib/glyphs";
import { pageFamily, type Inking } from "@/lib/page-font";
import { cn } from "@/lib/utils";

interface WordProps extends HTMLAttributes<HTMLSpanElement> {
  page: number;
  word: GlyphWord;
  /** The word itself, for screen readers, search and copying. The glyph is only a picture of it. */
  text?: string;
  inking?: Inking;
  /** Keeps the word's place without drawing it. */
  blank?: boolean;
  /** How the word is drawn when the font isn't here. */
  markup?: string | null;
  /** The font is still on its way, so that drawing is only for somebody who prints the page now. */
  waiting?: boolean;
  /** Space before the word, in em. */
  space?: number;
}

export function Word({ page, word, text, inking = "full", blank, markup, waiting, space = 0, className, style, ...rest }: WordProps) {
  return (
    <span
      className={cn("q-word", className)}
      style={{ width: `${word.width}em`, marginInlineStart: space ? `${space}em` : undefined, ...style }}
      {...rest}
    >
      {blank ? null : markup ? (
        <span aria-hidden="true" className={cn("q-text-version", `ink-${inking}`, waiting && "hidden print:inline")} dangerouslySetInnerHTML={{ __html: markup }} />
      ) : (
        <span aria-hidden="true" className={`q-glyph ${pageFamily(page)} ink-${inking}`}>
          {word.glyph}
        </span>
      )}
      {text && <span className="q-text">{text} </span>}
    </span>
  );
}
