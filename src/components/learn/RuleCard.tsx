"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { ArabicText } from "@/components/ui/ArabicText";
import { ExampleCard } from "./ExampleCard";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";
import type { QuranicExample, ArabicLetter } from "@/lib/types";

interface RuleCardProps {
  titleEn: string;
  titleAr: string;
  description: string;
  descriptionAr?: string;
  letters?: ArabicLetter[];
  examples?: QuranicExample[];
  commonMistakes?: string[];
  commonMistakesAr?: string[];
  color?: string;
  mnemonicAr?: string;
  mnemonicEn?: string;
  defaultExpanded?: boolean;
}

export function RuleCard({
  titleEn,
  titleAr,
  description,
  descriptionAr,
  letters,
  examples,
  commonMistakes,
  commonMistakesAr,
  color,
  mnemonicAr,
  mnemonicEn,
  defaultExpanded = false,
}: RuleCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const { t, isAr } = useTranslation();

  const primaryTitle = isAr ? titleAr : titleEn;
  const secondaryTitle = isAr ? titleEn : titleAr;
  const desc = isAr && descriptionAr ? descriptionAr : description;
  const mistakes = isAr && commonMistakesAr ? commonMistakesAr : commonMistakes;

  return (
    <Card className="overflow-hidden">
      <h3>
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="w-full text-start flex items-baseline gap-3 min-h-[44px]"
          aria-expanded={expanded}
        >
          {color && (
            <span className="size-3 rounded-full shrink-0" style={{ backgroundColor: color }} aria-hidden="true" />
          )}
          <span className="flex flex-1 flex-wrap items-baseline gap-x-3 min-w-0">
            <span className="font-bold text-h3">{primaryTitle}</span>
            {isAr ? (
              <span className="text-small text-text-muted">{secondaryTitle}</span>
            ) : (
              <ArabicText text={secondaryTitle} size="sm" className="text-text-muted !leading-normal" />
            )}
          </span>
          <svg
            className={cn("w-5 h-5 self-center text-text-muted transition-transform shrink-0", expanded && "rotate-180")}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
      </h3>
      <p className="mt-1">{desc}</p>

      {expanded && (
        <div className="mt-5 space-y-5">
          {letters && letters.length > 0 && (
            <div>
              <h4 className="text-small font-bold mb-2">{t("module.letters")}</h4>
              <div className="flex flex-wrap gap-2">
                {letters.map((letter) => (
                  <div
                    key={letter.arabic + (letter.name_en ?? "")}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border"
                  >
                    <ArabicText text={letter.arabic} size="sm" />
                    <span className="text-micro text-text-muted">{isAr ? (letter.name_ar ?? letter.name_en) : letter.name_en}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {mnemonicAr && (
            <div className="p-3 rounded-lg bg-bg-subtle">
              <p className="text-micro font-semibold text-text-muted mb-1">{t("module.mnemonic")}</p>
              <ArabicText text={mnemonicAr} size="sm" />
              {mnemonicEn && !isAr && <p className="text-micro text-text-muted mt-1">{mnemonicEn}</p>}
            </div>
          )}

          {examples && examples.length > 0 && (
            <div>
              <h4 className="text-small font-bold mb-2">{t("module.quranicExamples")}</h4>
              <div className="grid gap-3">
                {examples.map((ex, i) => (
                  <ExampleCard key={i} example={ex} color={color} />
                ))}
              </div>
            </div>
          )}

          {mistakes && mistakes.length > 0 && (
            <div>
              <h4 className="text-small font-bold text-err mb-2">{t("module.commonMistakes")}</h4>
              <ul className="space-y-1">
                {mistakes.map((mistake, i) => (
                  <li key={i} className="text-small flex gap-2">
                    <svg className="w-4 h-4 text-err shrink-0 mt-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="15" y1="9" x2="9" y2="15" />
                      <line x1="9" y1="9" x2="15" y2="15" />
                    </svg>
                    {mistake}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
