"use client";

import { Button, ButtonLink } from "@/components/ui/Button";
import { useTranslation } from "@/lib/i18n";

type LocaleLabel = string | { en: string; ar?: string };

interface LessonNavigationProps {
  prevHref?: string;
  prevLabel?: LocaleLabel;
  nextHref?: string;
  nextLabel?: LocaleLabel;
  onMarkComplete?: () => void;
  isComplete?: boolean;
  practiceModuleId?: string;
}

function pickLabel(label: LocaleLabel | undefined, isAr: boolean): string | undefined {
  if (!label) return undefined;
  if (typeof label === "string") return label;
  return isAr && label.ar ? label.ar : label.en;
}

const ChevronStartIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="rtl:-scale-x-100" aria-hidden="true">
    <polyline points="15 18 9 12 15 6" />
  </svg>
);

const ChevronEndIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="rtl:-scale-x-100" aria-hidden="true">
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

export function LessonNavigation({
  prevHref,
  prevLabel,
  nextHref,
  nextLabel,
  onMarkComplete,
  isComplete,
  practiceModuleId,
}: LessonNavigationProps) {
  const { t, isAr } = useTranslation();
  const prevText = pickLabel(prevLabel, isAr) ?? t("common.previous");
  const nextText = pickLabel(nextLabel, isAr) ?? t("common.next");

  return (
    <div className="space-y-6 border-t border-border pt-6">
      <div className="flex flex-wrap gap-3">
        {practiceModuleId && (
          <ButtonLink href={`/practice/${practiceModuleId}`}>{t("learn.practiceThisModule")}</ButtonLink>
        )}
        {onMarkComplete && (
          <Button variant="outline" onClick={onMarkComplete} disabled={isComplete}>
            {isComplete ? t("common.completed") : t("common.markComplete")}
          </Button>
        )}
      </div>
      <div className="flex flex-wrap justify-between gap-3">
        {prevHref && (
          <ButtonLink href={prevHref} variant="ghost" className="gap-2 px-0">
            <ChevronStartIcon />
            {prevText}
          </ButtonLink>
        )}
        {nextHref && (
          <ButtonLink href={nextHref} variant="ghost" className="ms-auto gap-2 px-0">
            {nextText}
            <ChevronEndIcon />
          </ButtonLink>
        )}
      </div>
    </div>
  );
}
