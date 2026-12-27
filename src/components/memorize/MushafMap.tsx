"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ButtonLink } from "@/components/ui/Button";
import type { Shade } from "@/lib/by-heart";
import { useTranslation } from "@/lib/i18n";
import { loadMap, strokes, type MapPage } from "@/lib/mushaf-map";
import { pageForJuz, TOTAL_JUZ, TOTAL_MUSHAF_PAGES, versesForPage } from "@/lib/navigation";
import { toArabicIndic } from "@/lib/utils";




// The sizes of the drawing: a page with 15 lines, and how far it is to the next page. The last juz is the longest, with 23.
const LINE = 1.8;
const WIDE = 20;
const TALL = 15 * LINE;
const STEP = 24;
const LONGEST = 23;
const FULL = LONGEST * STEP;

const JUZ = Array.from({ length: TOTAL_JUZ }, (_, i) => ({
  juz: i + 1,
  first: pageForJuz(i + 1),
  pages: (i + 1 < TOTAL_JUZ ? pageForJuz(i + 2) : TOTAL_MUSHAF_PAGES + 1) - pageForJuz(i + 1),
}));

interface MushafMapProps {
  shade: (verseKey: string) => Shade;
  /** What there is to say about a page. */
  describe: (page: number) => string;
}

/** All 604 pages, small, with the lines of every verse. Each row is a juz, and it runs from right to left like the book. */
export function MushafMap({ shade, describe }: MushafMapProps) {
  const { t, isAr } = useTranslation();
  const router = useRouter();
  const [map, setMap] = useState<MapPage[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [chosen, setChosen] = useState(1);
  // Under the mouse. A finger or a key chooses a page, and then there's a button that opens it.
  const [over, setOver] = useState<number | null>(null);
  const touched = useRef(false);

  useEffect(() => {
    let alive = true;
    loadMap().then(
      (pages) => alive && setMap(pages),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, []);

  const pageAt = (event: PointerEvent): number | null => {
    const row = (event.target as Element).closest<SVGElement>("[data-first]");
    if (!row) return null;
    const { right, width } = row.getBoundingClientRect();
    const at = Math.floor((((right - event.clientX) / width) * FULL) / STEP);
    return at < Number(row.dataset.pages) ? Number(row.dataset.first) + Math.max(0, at) : null;
  };

  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Enter") return router.push(`/mushaf/page/${chosen}`);
    // The next page is on the left, and the next juz is a row down.
    const by = { ArrowLeft: 1, ArrowRight: -1, ArrowDown: 20, ArrowUp: -20, PageDown: 20, PageUp: -20 }[event.key];
    const to = event.key === "Home" ? 1 : event.key === "End" ? TOTAL_MUSHAF_PAGES : by && chosen + by;
    if (!to) return;
    event.preventDefault();
    setChosen(Math.min(TOTAL_MUSHAF_PAGES, Math.max(1, to)));
  };

  if (failed) return <p className="mt-6">{t("heart.mapFailed")}</p>;
  const shown = over ?? chosen;

  return (
    <div>
      <div
        role="slider"
        tabIndex={0}
        aria-label={t("heart.mapLabel")}
        aria-valuemin={1}
        aria-valuemax={TOTAL_MUSHAF_PAGES}
        aria-valuenow={chosen}
        aria-valuetext={describe(chosen)}
        onKeyDown={onKey}
        onPointerDown={(event) => (touched.current = event.pointerType !== "mouse")}
        onPointerMove={(event) => event.pointerType === "mouse" && setOver(pageAt(event))}
        onPointerLeave={() => setOver(null)}
        onPointerUp={(event) => {
          const page = pageAt(event);
          if (page === null) return;
          setChosen(page);
          if (!touched.current && event.button === 0) router.push(`/mushaf/page/${page}`);
        }}
        dir="rtl"
        className="cursor-pointer select-none lg:columns-2 lg:gap-x-10"
      >
        {JUZ.map((row) => (
          <Row key={row.juz} {...row} map={map} shade={shade} shown={shown} label={isAr ? toArabicIndic(row.juz) : String(row.juz)} />
        ))}
      </div>
      <div className="sticky bottom-[calc(var(--bar)+var(--player))] z-10 mt-3 flex min-h-[4.5rem] flex-wrap items-center justify-between gap-x-8 gap-y-1 border-t border-ink bg-paper py-2">
        <p>{describe(shown)}</p>
        <ButtonLink href={`/mushaf/page/${shown}`} variant="ghost">
          {t("heart.openPage")}
        </ButtonLink>
      </div>
    </div>
  );
}

interface RowProps {
  juz: number;
  first: number;
  pages: number;
  map: MapPage[] | null;
  shade: (verseKey: string) => Shade;
  shown: number;
  label: ReactNode;
}

function Row({ juz, first, pages, map, shade, shown, label }: RowProps) {
  const pale = useMemo(() => map && draw(map, first, pages, () => 1)[1], [map, first, pages]);
  const ink = useMemo(() => map && draw(map, first, pages, shade), [map, first, pages, shade]);
  const at = shown - first;

  return (
    <div className="flex break-inside-avoid items-center gap-2 pb-[0.3rem] lg:gap-3 lg:pb-[0.55rem]" data-juz={juz}>
      <span className="w-6 shrink-0 text-small leading-none tabular-nums lg:w-7">{label}</span>
      <svg data-first={first} data-pages={pages} viewBox={`0 0 ${FULL} ${TALL}`} className="block min-w-0 flex-1 overflow-visible" fill="none" strokeWidth="1.1" aria-hidden="true">
        {/* So that the gaps between the lines can be pressed too. */}
        <rect width={FULL} height={TALL} fill="transparent" />
        {pale && <path d={pale} stroke="var(--line)" />}
        {ink && ([1, 2, 3] as const).map((level) => ink[level] && <path key={level} d={ink[level]} stroke="var(--ink)" opacity={SHADES[level]} />)}
        {at >= 0 && at < pages && <rect x={FULL - at * STEP - WIDE - 1.6} y={-1.8} width={WIDE + 3.2} height={TALL + 3.2} stroke="var(--ink)" strokeWidth="1.2" />}
      </svg>
    </div>
  );
}

const SHADES = { 1: 0.4, 2: 0.68, 3: 1 };

/** The path of the lines in each shade, for a row of pages. */
function draw(map: MapPage[], first: number, pages: number, shade: (verseKey: string) => Shade): Record<Shade, string> {
  const paths: Record<Shade, string> = { 0: "", 1: "", 2: "", 3: "" };
  for (let i = 0; i < pages; i++) {
    const page = map[first + i - 1];
    const right = FULL - i * STEP;
    // The opening two pages have fewer lines, and those stand in the middle.
    const top = ((15 - page.lines.length) / 2 + 0.5) * LINE;
    const verses = versesForPage(first + i).map(shade);
    for (let from = 0, to = 0; from < verses.length; from = to) {
      while (to < verses.length && verses[to] === verses[from]) to++;
      for (const [line, start, end] of strokes(page, from - 1, to - 1)) {
        paths[verses[from]] += `M${round(right - (start / 100) * WIDE)} ${round(top + line * LINE)}h${round(((start - end) / 100) * WIDE)}`;
      }
    }
  }
  return paths;
}

const round = (n: number) => Math.round(n * 10) / 10;
