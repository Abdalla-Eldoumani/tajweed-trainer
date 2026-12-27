"use client";

import { useState, type ReactNode } from "react";
import { Prose } from "@/components/ui/Prose";
import { useTranslation } from "@/lib/i18n";
import { cn, curly } from "@/lib/utils";
import type { ArabicLetter } from "@/lib/types";
import { alone, LetterName } from "../parts";

export interface Place {
  id: string;
  title_en: string;
  title_ar: string;
  letters: ArabicLetter[];
  note?: string;
  note_ar?: string;
}

interface PlacesProps {
  places: Place[];
  /** The drawing, with the chosen place filled in. */
  figure: (place: string, choose: (place: string) => void) => ReactNode;
}

/** A drawing, and beside it the places that are in it. Choosing a letter in either fills its place. */
export function Places({ places, figure }: PlacesProps) {
  const { isAr } = useTranslation();
  const [place, setPlace] = useState(places[0].id);

  return (
    <div className="mt-8 grid items-start gap-x-14 gap-y-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {/* On a phone the drawing stays in sight while its places go by under it. */}
      <div className="sticky top-0 z-10 bg-paper pb-2 md:top-6">{figure(place, setPlace)}</div>
      <ul className="border-b border-line">
        {places.map((own) => {
          const chosen = own.id === place;
          const note = isAr ? own.note_ar : own.note;
          return (
            <li key={own.id} className="border-t border-line">
              <button
                type="button"
                aria-pressed={chosen}
                onClick={() => setPlace(own.id)}
                className={cn("w-full border-s-[3px] py-4 ps-5 text-start", chosen ? "border-ink" : "border-transparent hover:border-line")}
              >
                <span className="flex flex-wrap gap-x-6">
                  {own.letters.map((letter) => (
                    <span key={letter.arabic} className="flex items-center gap-2.5">
                      <span className="font-letter text-[2.75rem] leading-[1.5]" lang="ar">
                        {alone(letter.arabic)}
                      </span>
                      <span className="text-soft">
                        <LetterName letter={letter} />
                      </span>
                    </span>
                  ))}
                </span>
                <span className="block">{curly(isAr ? own.title_ar : own.title_en)}</span>
                {note && (
                  <span className="mt-1 block text-soft">
                    <Prose>{note}</Prose>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
