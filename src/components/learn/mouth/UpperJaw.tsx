"use client";

import { LetterMarks, type MouthLetters } from "./Mouth";
import { crown, curve, GUM, JAW_EDGE, PRESSES, RIDGES, UPPER_TEETH, VEIL } from "./shapes";

interface UpperJawProps {
  place: string | null;
  letters: MouthLetters[];
  onSelect: (place: string) => void;
  label: string;
  /** Names for the teeth at the front and at the side. */
  front: string;
  side: string;
}

/** The upper jaw as you'd see it from below, for the two places that are along the side of the tongue. */
export function UpperJaw({ place, letters, onSelect, label, front, side }: UpperJawProps) {
  return (
    <svg
      viewBox="20 -20 760 790"
      role="img"
      aria-label={label}
      direction="ltr"
      className="block h-auto w-full"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <g strokeWidth="1.75" className="stroke-ink">
        <path d={`${curve(JAW_EDGE)}L${GUM[GUM.length - 1]}`} className="fill-wash" stroke="none" />
        <path d={curve([...GUM, ...[...VEIL].reverse().slice(1)])} className="fill-paper" vectorEffect="non-scaling-stroke" />
        <path d={curve(JAW_EDGE)} fill="none" vectorEffect="non-scaling-stroke" />
      </g>
      <g fill="none" strokeWidth="1.25" className="stroke-soft">
        {RIDGES.map((line, i) => (
          <path key={i} d={curve(line)} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
      <g strokeWidth="1.5" className="fill-paper stroke-ink">
        {UPPER_TEETH.map((tooth, i) => (
          <g key={i}>
            <path d={curve(crown(tooth), true)} vectorEffect="non-scaling-stroke" />
            {tooth.kind !== "front" && (
              <path d={curve(crown(tooth, 0.5), true)} strokeWidth="1" className="fill-none stroke-soft" vectorEffect="non-scaling-stroke" />
            )}
          </g>
        ))}
      </g>
      {(PRESSES[place ?? ""] ?? []).map((press, i) => (
        <path key={i} d={curve(press)} fill="none" strokeWidth="26" className="stroke-ink" />
      ))}
      <LetterMarks letters={letters} place={place} onSelect={onSelect} size={58} />
      <g className="fill-soft" fontSize="32" textAnchor="middle">
        <text x="400" y="16">{front}</text>
        <text x="652" y="592">{side}</text>
      </g>
    </svg>
  );
}
