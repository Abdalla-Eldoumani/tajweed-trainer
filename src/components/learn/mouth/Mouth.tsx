"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
  AIRWAY,
  BACK_WALL,
  between,
  CHIN,
  CONTACTS,
  curve,
  EPIGLOTTIS,
  FLOOR,
  FOLDS,
  HYOID,
  JAW_BONE,
  LARYNX_BACK,
  LARYNX_FRONT,
  lifted,
  LOWER_TOOTH,
  NOSE_FLOOR,
  NOSE_SKIN,
  NOSE_SPACE,
  PALATE,
  PALATE_BONE,
  postureOf,
  ROOF,
  SHELVES,
  SPACES,
  THYROID,
  UPPER_GUM_FRONT,
  UPPER_LIP,
  UPPER_TOOTH,
  UVULA,
  type Point,
  type Posture,
} from "./shapes";

const MOVE_MS = 320;

/** The posture for a place, moving there from the one before. */
function usePosture(place: string | null): Posture {
  const [posture, setPosture] = useState(() => postureOf(place));
  const now = useRef(posture);

  useEffect(() => {
    const from = now.current;
    const to = postureOf(place);
    if (from === to) return;
    const show = (next: Posture) => setPosture((now.current = next));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return show(to);
    let frame = 0;
    const start = performance.now();
    const step = (time: number) => {
      const t = Math.min(1, (time - start) / MOVE_MS);
      show(t === 1 ? to : between(from, to, 1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [place]);

  return posture;
}

// A curve that goes on from the last one instead of starting its own line.
const on = (points: readonly Point[]) => curve(points).replace(/^M[^C]*/, "");
const joined = (runs: readonly Point[][]) =>
  runs.map((run, i) => (i === 0 ? curve(run) : `L${run[0]}${run.length > 1 ? on(run) : ""}`)).join("") + "Z";

const UPPER_JAW = curve(UPPER_LIP) + on(UPPER_GUM_FRONT) + `L${PALATE[0]}` + on(PALATE) + on(UVULA) + on(NOSE_FLOOR);
const BACK = curve(NOSE_SKIN) + on(ROOF) + on(BACK_WALL) + "L1400 1520V-70Z";
const AIR = joined(AIRWAY);
const NOSE_AIR = joined(NOSE_SPACE);

export interface MouthLetters {
  place: string;
  letters: string[];
  /** Where they stand, and the points their lines go to. */
  at: Point;
  to: Point[];
}

interface MouthProps {
  /** The part of the drawing to show: left, top, width and height. */
  view: readonly [number, number, number, number];
  /** The place that's filled in, an id from makharij.json. */
  place: string | null;
  letters?: MouthLetters[];
  onSelect?: (place: string) => void;
  /** Size of the letters, in the drawing's own units. */
  letterSize?: number;
  label: string;
  children?: ReactNode;
  className?: string;
}

/** The mouth and the throat cut down the middle, facing left. The tongue and the jaw go to the place that's chosen. */
export function Mouth({ view, place, letters = [], onSelect, letterSize = 46, label, children, className }: MouthProps) {
  const id = useId();
  const { under, top, lip, jaw } = usePosture(place);
  const lift = (points: readonly Point[]) => lifted(points, jaw);

  const tongue = lift([...under, ...top]);
  const floor = lift(FLOOR);
  const chin = curve(lift([...lip, ...CHIN.slice(1)]));
  const lower =
    `${chin}L686 1520${on([...LARYNX_FRONT].reverse())}L640 1258L732 1142L812 1064L700 900` +
    `L${floor[floor.length - 1]}${on([...floor].reverse())}L${lift([[300, 830]])[0]}Z`;
  const space = place ? SPACES[place] : undefined;
  const nose = place === "al-khayshoom";
  const contact = place ? CONTACTS[place] : undefined;

  return (
    <svg
      viewBox={view.join(" ")}
      role="img"
      aria-label={label}
      direction="ltr"
      className={cn("block h-auto w-full", className)}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <g className="fill-wash">
        <path d={BACK} />
      </g>
      {nose && <path d={NOSE_AIR} className="fill-ink" />}
      {space && (
        <>
          <clipPath id={id}>
            <rect x={place === "al-jawf" ? 0 : 640} y={space[0]} width="400" height={space[1] - space[0]} transform={place === "al-jawf" ? "scale(3 1)" : undefined} />
          </clipPath>
          <path d={AIR} clipPath={`url(#${id})`} className="fill-ink" />
        </>
      )}
      <g className="fill-wash">
        <path d={`${UPPER_JAW}Z`} />
        <path d={lower} />
        <path d={`${curve(LARYNX_BACK)}Z`} />
      </g>
      <path
        d={`${curve(tongue)}L800 1080${on([[800, 1080], [700, 1098], [590, 1084], [500, 1020], [452, 950], tongue[0]])}Z`}
        className="fill-line"
      />

      {/* Only where the nose is seen whole and nothing is written in it. */}
      {view[2] > 1000 && (
        <g fill="none" strokeWidth="1.25" className="stroke-soft">
          {SHELVES.map((shelf, i) => (
            <path key={i} d={curve(shelf)} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
      )}
      <g strokeWidth="1.25" className="fill-paper stroke-ink">
        {[PALATE_BONE, lift(JAW_BONE), HYOID, THYROID].map((bone, i) => (
          <path key={i} d={curve(bone, true)} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
      <g fill="none" strokeWidth="1.75" className="stroke-ink">
        <path d={curve(tongue)} strokeWidth="2.25" vectorEffect="non-scaling-stroke" />
        <path d={curve(EPIGLOTTIS, true)} className="fill-wash" vectorEffect="non-scaling-stroke" />
        {[
          curve(NOSE_SKIN),
          curve([...ROOF, ...BACK_WALL.slice(1)]),
          curve(UPPER_LIP) + on(UPPER_GUM_FRONT),
          curve(PALATE) + on(UVULA) + on(NOSE_FLOOR),
          chin,
          curve(floor),
          curve(LARYNX_FRONT),
          curve(LARYNX_BACK),
          ...FOLDS.map((fold) => curve(fold)),
        ].map((d, i) => (
          <path key={i} d={d} vectorEffect="non-scaling-stroke" />
        ))}
        <path d={curve(UPPER_TOOTH, true)} className="fill-paper" vectorEffect="non-scaling-stroke" />
        <path d={curve(lift(LOWER_TOOTH), true)} className="fill-paper" vectorEffect="non-scaling-stroke" />
      </g>
      {contact && <path d={curve(contact)} fill="none" strokeWidth="22" className="stroke-ink" />}

      <LetterMarks letters={letters} place={place} onSelect={onSelect} size={letterSize} />
      {children}
    </svg>
  );
}

interface LetterMarksProps {
  letters: MouthLetters[];
  place: string | null;
  onSelect?: (place: string) => void;
  size: number;
}

/** Letters standing at their places. They answer to a click, and the list beside the drawing does the same for a keyboard. */
export function LetterMarks({ letters, place, onSelect, size }: LetterMarksProps) {
  return letters.map(({ place: own, letters: text, at: [x, y], to }) => {
    const chosen = own === place;
    const width = text.length * size * 0.95;
    return (
      <g
        key={own}
        aria-hidden="true"
        onClick={onSelect && (() => onSelect(own))}
        className={cn(onSelect && "cursor-pointer", chosen || !onSelect ? "fill-ink stroke-ink" : "fill-soft stroke-soft")}
      >
        <rect x={x - width / 2 - 12} y={y - size * 0.95} width={width + 24} height={size * 1.5} fill="transparent" stroke="none" />
        {to.map((end) => {
          const beside = Math.abs(end[0] - x) > width / 2;
          return (
            <line
              key={String(end)}
              x1={beside ? x + Math.sign(end[0] - x) * (width / 2 + 8) : x}
              y1={beside ? y - size * 0.22 : y + (end[1] > y ? size * 0.5 : -size)}
              x2={end[0]}
              y2={end[1]}
              strokeWidth={chosen ? 1.75 : 1}
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
        {text.map((letter, i) => (
          <text
            key={letter}
            x={x + (((text.length - 1) / 2 - i) * width) / text.length}
            y={y}
            textAnchor="middle"
            stroke="none"
            className="font-letter"
            fontSize={size}
          >
            {letter}
          </text>
        ))}
      </g>
    );
  });
}
