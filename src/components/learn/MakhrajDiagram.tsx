"use client";

import { useEffect, useState } from "react";
import { ArabicText } from "@/components/ui/ArabicText";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import makharijData from "@/data/content/makharij.json";
import { HeadSection, type RegionId } from "./HeadSection";

interface Letter {
  arabic: string;
  name_en: string;
  name_ar?: string;
  condition?: string;
  condition_ar?: string;
}

interface Point {
  id: string;
  title_en: string;
  title_ar?: string;
  letters: Letter[];
  note?: string;
  note_ar?: string;
}

interface Region {
  id: RegionId;
  title_en: string;
  title_ar: string;
  description: string;
  description_ar?: string;
  letters?: Letter[];
  sub_points?: Point[];
}

const REGIONS = makharijData.regions as Region[];

function Letters({ letters }: { letters: Letter[] }) {
  const { isAr } = useTranslation();
  return (
    <ul className="flex flex-wrap gap-x-5">
      {letters.map((l) => {
        const condition = isAr ? (l.condition_ar ?? l.condition) : l.condition;
        return (
          <li key={l.arabic + l.name_en} className="flex items-baseline gap-2">
            <ArabicText text={l.arabic} size="md" className="!leading-normal" />
            <span className="text-small">{isAr ? (l.name_ar ?? l.name_en) : l.name_en}</span>
            {condition && <span className="text-small text-text-muted">{condition}</span>}
          </li>
        );
      })}
    </ul>
  );
}

export function MakhrajDiagram() {
  const { t, isAr } = useTranslation();
  const [selected, setSelected] = useState<RegionId>("al-jawf");

  // A quiz answer links to one region of this lesson.
  useEffect(() => {
    const linked = REGIONS.find((r) => `#${r.id}` === window.location.hash);
    if (linked) setSelected(linked.id);
  }, []);

  const title = (r: Region) => (isAr ? r.title_ar : r.title_en);
  const current = REGIONS.find((r) => r.id === selected)!;

  return (
    <div className="grid gap-x-10 gap-y-6 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] items-start">
      <div className="mx-auto w-full max-w-sm md:sticky md:top-6">
        <HeadSection
          selected={selected}
          onSelect={setSelected}
          label={t("makharij.diagramAlt").replace("{region}", title(current))}
        />
      </div>

      <ul className="divide-y divide-border border-y border-border">
        {REGIONS.map((r) => {
          const open = r.id === selected;
          return (
            <li key={r.id} id={r.id} className="scroll-mt-20">
              <h3>
                <button
                  type="button"
                  onClick={() => setSelected(r.id)}
                  aria-expanded={open}
                  className="flex w-full flex-wrap items-baseline justify-between gap-x-4 py-3 text-start hover:bg-bg-subtle"
                >
                  <span className="flex items-baseline gap-3">
                    <span
                      className={cn("size-3 shrink-0 rounded-full border border-[var(--primary)]", open && "bg-[var(--primary)]")}
                      aria-hidden="true"
                    />
                    <span className="font-bold">{title(r)}</span>
                  </span>
                  {!isAr && <ArabicText text={r.title_ar} size="sm" className="text-text-muted !leading-normal" />}
                </button>
              </h3>
              {open && (
                <div className="space-y-3 pb-5">
                  <p className="text-small text-text-muted">{isAr ? (r.description_ar ?? r.description) : r.description}</p>
                  {r.letters && <Letters letters={r.letters} />}
                  {r.sub_points && (
                    <ul className="space-y-3">
                      {r.sub_points.map((p) => (
                        <li key={p.id}>
                          <Letters letters={p.letters} />
                          <p className="text-small text-text-muted">{isAr ? (p.title_ar ?? p.title_en) : p.title_en}</p>
                          {p.note && <p className="text-small text-text-muted">{isAr ? (p.note_ar ?? p.note) : p.note}</p>}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
