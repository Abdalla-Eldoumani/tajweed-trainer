"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { useMemorizationReviews } from "@/hooks/useMemorizationReviews";
import { useCount } from "@/lib/count";
import { useTranslation } from "@/lib/i18n";
import type { RecallGrade } from "@/lib/types";
import { cn, toArabicIndic } from "@/lib/utils";

const GRADES: readonly RecallGrade[] = ["again", "hard", "good", "easy"];

interface GradesProps {
  verseKey: string;
  /** Enter gives this one. */
  likely?: RecallGrade;
  /** With a hint it can't be better than hard. */
  hinted?: boolean;
  onGrade: (grade: RecallGrade) => void;
  onSkip?: () => void;
}

/** How a verse went, under the keys 1 to 4, each with the day it brings the verse back. */
export function Grades({ verseKey, likely = "good", hinted = false, onGrade, onSkip }: GradesProps) {
  const { t, isAr } = useTranslation();
  const count = useCount();
  const { recordReview, preview } = useMemorizationReviews();
  const days = preview(verseKey);
  const likelyRow = useRef<HTMLButtonElement>(null);
  const enter = hinted && likely !== "again" ? "hard" : likely;
  const tooGood = (grade: RecallGrade) => hinted && (grade === "good" || grade === "easy");

  const give = (grade: RecallGrade) => {
    if (tooGood(grade)) return;
    recordReview(verseKey, grade);
    onGrade(grade);
  };

  const keyed = useRef(give);
  useEffect(() => {
    keyed.current = give;
  });
  useEffect(() => {
    likelyRow.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector("dialog[open]")) return;
      if (/^[1-4]$/.test(event.key)) keyed.current(GRADES[Number(event.key) - 1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="mx-auto mt-6 max-w-read">
      <h2 id="how" className="text-h3 font-bold">
        {t("heart.how")}
      </h2>
      {hinted && <p className="mt-1 text-soft">{t("heart.capped")}</p>}
      <ol aria-labelledby="how" className="mt-3 border-b border-line">
        {GRADES.map((grade, i) => (
          <li key={grade} className="border-t border-line">
            <button
              ref={grade === enter ? likelyRow : undefined}
              type="button"
              aria-keyshortcuts={String(i + 1)}
              aria-disabled={tooGood(grade) || undefined}
              onClick={() => give(grade)}
              className={cn("flex min-h-tap w-full items-baseline gap-4 py-2.5 text-start", tooGood(grade) ? "cursor-default text-soft" : "hover:bg-wash")}
            >
              <span className="w-5 shrink-0 text-center tabular-nums" aria-hidden="true">
                {isAr ? toArabicIndic(i + 1) : i + 1}
              </span>
              <span className={cn("flex-1", !tooGood(grade) && "font-bold")}>{t(`heart.grade.${grade}`)}</span>
              {!tooGood(grade) && <span className="text-soft">{days[grade] === 1 ? t("heart.tomorrow") : t("heart.inDays").replace("{days}", count("day", days[grade], true))}</span>}
            </button>
          </li>
        ))}
      </ol>
      {onSkip && (
        <Button variant="ghost" className="mt-2" onClick={onSkip}>
          {t("heart.dontGrade")}
        </Button>
      )}
    </div>
  );
}
