"use client";

import { Fragment, memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { PageFont, usePageFonts, type Drawn } from "@/components/quran/PageFont";
import { NoteLines, useMeasure } from "@/components/quran/NoteLines";
import { useTextFit } from "@/components/quran/useTextFit";
import { useTranslation } from "@/lib/i18n";
import type { GlyphWord, InkedPart } from "@/lib/glyphs";
import { flow, type PageLine, type PageSetting, type PageWord } from "@/lib/mushaf-page";
import { pageFamily, type Inking } from "@/lib/page-font";
import type { TextWord } from "@/lib/text-inks";
import { layOutLine } from "@/lib/verse-layout";
import { cn, surahName, toArabicIndic } from "@/lib/utils";
import type { SurahHeader } from "@/lib/types";
import { SurahBand } from "./SurahBand";
import "./mushaf.css";

/**
 * What a word is doing, in any number of these with spaces between: "playing", "lit", "open", "covered", "faded".
 * And a marker: "closed" when its verse is covered, "picked", and "noted" when the reader wrote something.
 */
export type Look = (word: PageWord) => string;

interface MushafPageProps {
  page: number;
  setting: PageSetting;
  juz: number;
  surahs: SurahHeader[];
  /** The words of the basmala, when a surah on the page opens with it. */
  basmala: { glyphs: GlyphWord[]; words: TextWord[] } | null;
  look: Look;
  /** How a word is inked, and which of its parts get a note. Without `noteFor` the page has none. */
  inking: (word: PageWord) => Inking;
  inkings: readonly Inking[];
  noteFor?: (part: InkedPart, word: PageWord) => string | null;
  onPress: (word: PageWord) => void;
}

export function MushafPage({ page, setting, juz, surahs, basmala, look, inking, inkings, noteFor, onPress }: MushafPageProps) {
  const { t, isAr } = useTranslation();
  const { lines, full } = setting;
  const words = useMemo(() => lines.flatMap((line) => (line.kind === "words" ? line.words : [])), [lines]);
  const pages = useMemo(() => (basmala ? [page, 1] : [page]), [page, basmala]);
  const shown = usePageFonts(pages);
  const sheet = useRef<HTMLDivElement>(null);
  useTextFit(sheet, noteFor ? "waiting" : shown, String(page));

  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const first = surahs.find(({ number }) => number === Number(words[0].verse.split(":")[0]));

  const press = (event: MouseEvent) => {
    const at = (event.target as Element).closest<HTMLElement>("[data-at]")?.dataset.at;
    if (at !== undefined && window.getSelection()?.isCollapsed !== false) onPress(words[Number(at)]);
  };

  const heading = (line: Exclude<PageLine, { kind: "words" }>) => {
    const surah = surahs.find(({ number }) => number === line.surah);
    if (line.kind === "surah") return surah && <SurahBand surah={surah} />;
    return (
      basmala && (
        <p className="m-row m-basmala">
          {basmala.glyphs.map((word, i) => (
            <span key={i} className="q-word" data-first={i === 0 || undefined} style={{ width: `${word.width}em`, "--space": "0.1em" } as CSSProperties}>
              <Glyph page={1} glyph={word} inking={inkings[0]} markup={shown === "text" ? basmala.words[i].markup : null} />
              <span className="q-text">{basmala.words[i].text} </span>
            </span>
          ))}
        </p>
      )
    );
  };

  const word = (own: PageWord, space: number, first: boolean) => (
    <Word key={own.at} page={page} word={own} space={space} first={first} state={look(own)} inking={inking(own)} shown={shown} />
  );

  return (
    <div className={cn("print:mx-auto", noteFor ? "print:w-fit" : "print:w-[33rem]")}>
      {pages.map((n) => (
        <PageFont key={n} page={n} inkings={inkings} />
      ))}
      <div className="mb-2 flex justify-between gap-4">
        <p>{first && surahName(first, isAr)}</p>
        {/* The heading over the page, where a phone's row has no room for it. */}
        <p aria-hidden="true" className="font-bold sm:hidden">
          {t("mushaf.pageNumber")} {num(page)}
        </p>
        <p>
          {t("mushaf.juz")} {num(juz)}
        </p>
      </div>
      <div className="m-frame">
        <div>
          <div className="py-3 sm:px-4 sm:py-5">
            <div className="m-page">
              {noteFor ? (
                <NotedSheet {...{ page, lines, words, full, noteFor, word, heading, press, shown }} />
              ) : (
                <div ref={sheet} className="m-sheet" style={{ "--full": full } as CSSProperties} dir="rtl" lang="ar" onClick={press}>
                  {lines.map((line, i) =>
                    line.kind === "words" ? (
                      <div key={i} className="m-row">
                        {pairs(line.words).map((pair, k) => (
                          <Fragment key={pair[0].at}>
                            {pair.length === 1 ? word(pair[0], line.space, k === 0) : <span className="m-keep">{pair.map((own, n) => word(own, line.space, k === 0 && n === 0))}</span>}{" "}
                          </Fragment>
                        ))}
                      </div>
                    ) : (
                      <Fragment key={i}>{heading(line)}</Fragment>
                    ),
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <p className="mt-2 text-center print:break-before-avoid">{num(page)}</p>
    </div>
  );
}

/** Words by themselves, and a verse's last word together with its marker. */
function pairs(words: PageWord[]): PageWord[][] {
  const out: PageWord[][] = [];
  for (const word of words) {
    const before = out.at(-1);
    if (word.marker && before) before.push(word);
    else out.push([word]);
  }
  return out;
}

function Glyph({ page, glyph, inking, markup }: { page: number; glyph: GlyphWord; inking: Inking; markup: string | null }) {
  return markup ? (
    <span aria-hidden="true" className={`q-text-version ink-${inking}`} dangerouslySetInnerHTML={{ __html: markup }} />
  ) : (
    <span aria-hidden="true" className={`q-glyph ${pageFamily(page)} ink-${inking}`}>
      {glyph.glyph}
    </span>
  );
}

interface WordProps {
  page: number;
  word: PageWord;
  space: number;
  first: boolean;
  state: string;
  inking: Inking;
  shown: Drawn;
}

/** A word, or the button that ends a verse. The words are for the pointer, and the button opens the verse from the keyboard too. */
const Word = memo(function Word({ page, word, space, first, state, inking, shown }: WordProps) {
  const { t, isAr } = useTranslation();
  const covered = state.includes("covered");
  const common = {
    "data-at": word.at,
    "data-verse-key": word.verse,
    "data-state": state || undefined,
    "data-first": first || undefined,
    className: "q-word",
    style: { width: `${word.glyph.width}em`, "--space": `${space}em` } as CSSProperties,
  };
  const glyph = <Glyph page={page} glyph={word.glyph} inking={inking} markup={shown === "text" ? word.markup : null} />;

  if (word.marker) {
    const ref = isAr ? toArabicIndic(word.verse) : word.verse;
    return (
      <button
        type="button"
        {...common}
        aria-label={t(state.includes("closed") ? "read.uncoverVerse" : "mushaf.openVerse").replace("{ref}", ref)}
        aria-current={state.includes("playing") ? "true" : undefined}
      >
        {glyph}
      </button>
    );
  }
  return (
    <span {...common}>
      {glyph}
      {!covered && <span className="q-text">{word.text} </span>}
    </span>
  );
});

const LETTERS_ON_A_PHONE = "screen and (max-width: 47.99rem)";
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

interface NotedSheetProps {
  page: number;
  shown: Drawn;
  lines: PageLine[];
  words: PageWord[];
  full: number;
  noteFor: (part: InkedPart, word: PageWord) => string | null;
  word: (word: PageWord, space: number, first: boolean) => React.ReactNode;
  heading: (line: Exclude<PageLine, { kind: "words" }>) => React.ReactNode;
  press: (event: MouseEvent) => void;
}

/** The same page with the notes under its lines. They need its width in px, so this one waits for the browser. */
function NotedSheet({ page, shown, lines, words, full, noteFor, word, heading, press }: NotedSheetProps) {
  const root = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ width: number; size: number; flows: boolean } | null>(null);
  const noteSize = 17;
  const measure = useMeasure(root, noteSize);
  const glyphs = useMemo(() => words.map(({ glyph }) => glyph), [words]);
  const places = useTextFit(root, shown, `${page} ${box?.size}`, glyphs);

  useIsomorphicLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => {
      const width = el.clientWidth;
      const flows = matchMedia(LETTERS_ON_A_PHONE).matches && !("printed" in document.documentElement.dataset);
      const size = flows ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--letters")) : width / full;
      setBox({ width, size, flows });
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    // The settings are attributes of <html>.
    const settings = new MutationObserver(read);
    settings.observe(document.documentElement, { attributes: true });
    return () => {
      observer.disconnect();
      settings.disconnect();
    };
  }, [full]);

  const set = useMemo(() => {
    if (!box || box.width === 0) return [];
    const { width, size, flows } = box;
    const across = width / size;
    const row = (own: PageWord[], space: number, align?: "start") => {
      const line = layOutLine(
        own.map(({ glyph }) => glyph),
        { width, size, space, align, noteSize, start: own[0].at, noteFor: (part, at) => noteFor(part, words[at]), measure, places },
      );
      return { own, line, align };
    };
    if (!flows) return lines.map((line) => (line.kind === "words" ? row(line.words, line.space) : line));

    const out: (PageLine | ReturnType<typeof row>)[] = [];
    let run: PageWord[] = [];
    const end = () => {
      const broken = flow(run, across);
      broken.forEach((own, i) => {
        const width = own.reduce((sum, { glyph }) => sum + glyph.width, 0);
        const last = i === broken.length - 1;
        out.push(row(own, last || own.length === 1 ? 0.1 : (across - width) / (own.length - 1), last ? "start" : undefined));
      });
      run = [];
    };
    for (const line of lines) {
      if (line.kind === "words") run = [...run, ...line.words];
      else {
        end();
        out.push(line);
      }
    }
    end();
    return out;
  }, [box, lines, words, noteFor, measure, places]);

  return (
    <div
      ref={root}
      className="m-sheet"
      data-noted=""
      style={{ "--full": full, "--wide": box?.width, fontSize: box ? `${box.size}px` : undefined } as CSSProperties}
      dir="rtl"
      lang="ar"
      onClick={press}
    >
      {set.map((line, i) =>
        "own" in line ? (
          <div key={i} className="m-row" style={{ height: `${line.line.height + 6}px`, justifyContent: line.align === "start" ? "flex-start" : undefined }}>
            {line.own.map((own, k) => (
              <Fragment key={own.at}>{word(own, line.line.space, k === 0)}</Fragment>
            ))}
            <NoteLines notes={line.line.notes} size={noteSize} />
          </div>
        ) : (
          <Fragment key={i}>{heading(line as Exclude<PageLine, { kind: "words" }>)}</Fragment>
        ),
      )}
    </div>
  );
}
