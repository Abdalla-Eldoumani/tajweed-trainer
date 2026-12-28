"use client";

import { useEffect, useState } from "react";
import { inkingCss, pageFamily, pageFontCss, type Inking } from "@/lib/page-font";

/** Puts a page's font in the document. React keeps one copy however many verses ask for it. */
export function PageFont({ page, inkings = ["full"] }: { page: number; inkings?: readonly Inking[] }) {
  return (
    <>
      <style href={pageFamily(page)} precedence="page-font">
        {pageFontCss(page)}
      </style>
      {inkings.map((inking) => (
        <style key={inking} href={`${pageFamily(page)}-${inking}`} precedence="page-font">
          {inkingCss(page, inking)}
        </style>
      ))}
    </>
  );
}

// Long enough that a font from the browser's cache never flashes the text version first.
const PATIENCE_MS = 700;

/** "waiting" for a moment, then "text" until the font is there. It's never "glyphs" before that. */
export type Drawn = "waiting" | "text" | "glyphs";

// What the other fonts wait for, though not for ever.
let ahead: Promise<unknown> = Promise.resolve();
const LONGEST_WAIT_MS = 4000;

/** `first` is for the verse a page opens with. On a slow connection it would have to share with those under it. */
export function usePageFonts(pages: readonly number[], first = false): Drawn {
  const key = pages.join(" ");
  const [ready, setReady] = useState<string | null>(null);
  const [late, setLate] = useState<string | null>(null);

  useEffect(() => {
    if (key === "") return;
    let alive = true;
    const timer = setTimeout(() => alive && setLate(key), PATIENCE_MS);
    const load = async () => {
      if (!document.fonts?.load) throw new Error("no font loading here");
      if (!first) await ahead;
      const all = Promise.all(key.split(" ").map((page) => document.fonts.load(`20px ${pageFamily(Number(page))}`, "\ufc41")));
      if (first) ahead = Promise.race([all.catch(() => {}), new Promise((done) => setTimeout(done, LONGEST_WAIT_MS))]);
      const loaded = await all;
      if (loaded.some((faces) => faces.length === 0)) throw new Error("no such font");
      if (alive) setReady(key);
    };
    load().catch(() => alive && setLate(key));
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [key, first]);

  if (ready === key) return "glyphs";
  return late === key ? "text" : "waiting";
}
