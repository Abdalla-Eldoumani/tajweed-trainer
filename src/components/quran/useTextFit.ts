"use client";

import { useEffect, useState, type RefObject } from "react";
import type { GlyphWord, InkedPart } from "@/lib/glyphs";
import type { Drawn } from "./PageFont";

// A word may stick out of its glyph's box by this much, because a glyph has room of its own at both ends.
const OVER = 1.08;

/** For each word, where the letters of its parts are, in em from its left edge. */
export type Places = readonly (readonly number[] | undefined)[];

/**
 * Fits the text version into the places of the glyphs. It's another hand, and a few words are much longer in it, so
 * those are set smaller. Its letters aren't where the glyph has them either, so their places are measured for the thin
 * lines of the notes.
 */
export function useTextFit(root: RefObject<HTMLElement | null>, shown: Drawn, key: string, words?: readonly GlyphWord[]): Places | null {
  const [measured, setMeasured] = useState<{ key: string; places: Places } | null>(null);

  useEffect(() => {
    if (shown !== "text" || !root.current) return;
    let alive = true;
    const fit = () => {
      if (!alive || !root.current) return;
      const places: (number[] | undefined)[] = [];
      root.current.querySelectorAll<HTMLElement>(".q-word").forEach((word, i) => {
        const text = word.querySelector<HTMLElement>(".q-text-version");
        if (!text) return;
        text.style.fontSize = "";
        const box = parseFloat(word.style.width) * parseFloat(getComputedStyle(word).fontSize);
        const ratio = text.getBoundingClientRect().width / box;
        if (ratio > OVER) text.style.fontSize = `${(TEXT_SIZE * OVER) / ratio}em`;
        // On a page of the mushaf the words say which one they are. A basmala over a surah doesn't.
        const at = word.dataset.at ?? (word.closest(".q-line") ? i : null);
        const own = at === null ? undefined : words?.[Number(at)];
        if (own) places[Number(at)] = findLetters(word, text, own.parts);
      });
      setMeasured({ key, places });
    };
    // Laying the words out is what asks for their font, and only then is there something to wait for.
    root.current.getBoundingClientRect();
    document.fonts.ready.then(fit);
    return () => {
      alive = false;
    };
  }, [root, shown, key, words]);

  return shown === "text" && measured?.key === key ? measured.places : null;
}

/** The size of .q-text-version in globals.css. */
const TEXT_SIZE = 0.87;

/** Letters that a note of a black letter can belong to, by its name. */
const BLACK: Record<string, RegExp> = {
  clear: /[\u0644-\u0646\u064b-\u064d\u08f0-\u08f2]/g,
  hold2: /[\u0627\u0648-\u064a\u0670]/g,
  light: /[\u0631\u0644]/g,
  heavy: /[\u0627\u0642]/g,
};

function findLetters(word: HTMLElement, text: HTMLElement, parts: readonly InkedPart[]): number[] {
  const { left } = word.getBoundingClientRect();
  const em = parseFloat(getComputedStyle(word).fontSize);
  const middleOf = (rect: DOMRect) => (rect.left + rect.width / 2 - left) / em;
  const own = text.getBoundingClientRect();
  const middle = middleOf(own);
  const wide = own.width / em / parseFloat(word.style.width);

  return parts.map((part) => {
    // Without its own letter, the place that the glyph has, moved in with the rest of the word.
    const about = middle + (part.x - parseFloat(word.style.width) / 2) * wide;
    const nearest = (xs: number[]) => xs.reduce((best, x) => (Math.abs(x - about) < Math.abs(best - about) ? x : best), xs[0] ?? about);
    if (part.ink === "plain") return nearest(BLACK[part.rules[0]] ? lettersIn(text, BLACK[part.rules[0]]).map(middleOf) : []);
    const letters = [...text.querySelectorAll(`.t-${part.ink}`)].map((letter) => middleOf(letter.getBoundingClientRect()));
    const alike = parts.filter(({ ink }) => ink === part.ink).sort((a, b) => b.x - a.x);
    // Both go from right to left.
    return letters.length === alike.length ? letters[alike.indexOf(part)] : nearest(letters);
  });
}

function lettersIn(text: HTMLElement, which: RegExp): DOMRect[] {
  const nodes = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
  const found: DOMRect[] = [];
  const range = document.createRange();
  for (let node = nodes.nextNode(); node; node = nodes.nextNode()) {
    for (const { index } of node.nodeValue!.matchAll(which)) {
      range.setStart(node, index);
      range.setEnd(node, index + 1);
      found.push(range.getBoundingClientRect());
    }
  }
  return found;
}
