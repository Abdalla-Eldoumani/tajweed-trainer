"use client";

import { useEffect, useState, type RefObject } from "react";
import type { Drawn } from "./PageFont";

// A word may stick out of its glyph's box by this much, because a glyph has room of its own at both ends.
const OVER = 1.08;

/**
 * Fits the text version into the places of the glyphs. It's another hand, and a few words are much longer in it, so
 * those are set smaller. Returns how much of its place each word fills, for the thin lines of the notes.
 */
export function useTextFit(root: RefObject<HTMLElement | null>, shown: Drawn, key: string): readonly number[] | null {
  const [filled, setFilled] = useState<{ key: string; by: number[] } | null>(null);

  useEffect(() => {
    if (shown !== "text" || !root.current) return;
    let alive = true;
    const fit = () => {
      if (!alive || !root.current) return;
      const by: number[] = [];
      root.current.querySelectorAll<HTMLElement>(".q-word").forEach((word, i) => {
        const text = word.querySelector<HTMLElement>(".q-text-version");
        if (!text) return;
        text.style.fontSize = "";
        const box = parseFloat(word.style.width) * parseFloat(getComputedStyle(word).fontSize);
        const ratio = text.getBoundingClientRect().width / box;
        if (ratio > OVER) text.style.fontSize = `${(TEXT_SIZE * OVER) / ratio}em`;
        // On a page of the mushaf the words say which one they are. A basmala over a surah doesn't.
        const at = word.dataset.at ?? (word.closest(".q-line") ? i : null);
        if (at !== null) by[Number(at)] = Math.min(ratio, OVER);
      });
      setFilled({ key, by });
    };
    document.fonts.ready.then(fit);
    return () => {
      alive = false;
    };
  }, [root, shown, key]);

  return shown === "text" && filled?.key === key ? filled.by : null;
}

/** The size of .q-text-version in globals.css. */
const TEXT_SIZE = 0.87;
