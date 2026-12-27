"use client";

import { useRef, useState } from "react";
import { Certificate } from "@/components/memorize/Certificate";
import { Pick, Sentence } from "@/components/ui/Sentence";
import { useKhatmah } from "@/hooks/useKhatmah";
import { useCount } from "@/lib/count";
import { useTranslation } from "@/lib/i18n";
import { computeKhatmahPace, targetDateForDuration } from "@/lib/khatmah";
import type { KhatmahPlan } from "@/lib/types";

const DAYS = [30, 60, 90] as const;
const WHENS = ["open", "30", "60", "90", "date"] as const;
type When = (typeof WHENS)[number];

const localDay = () => new Date().toLocaleDateString("en-CA");
const whenOf = (plan: KhatmahPlan | null): When => {
  if (!plan) return "open";
  const days = DAYS.find((n) => targetDateForDuration(plan.startDate, n) === plan.targetDate);
  return days ? (String(days) as When) : "date";
};

/** A day to have read the whole mushaf by, and how many pages a day that takes. Reading the mushaf here moves it on. */
export function Khatmah() {
  const { t, isAr } = useTranslation();
  const count = useCount();
  const { plan, currentPage, save, clear, mounted } = useKhatmah();
  // Somebody who picks "some day" by mistake gets the same plan back.
  const before = useRef<KhatmahPlan | null>(null);
  const [own, setOwn] = useState(false);
  if (!mounted) return null;

  const today = localDay();
  const when = own && plan ? "date" : whenOf(plan);
  const from = plan ?? before.current ?? { startDate: today, startPage: currentPage, targetDate: today };
  const until = (targetDate: string) => save({ startDate: from.startDate, startPage: from.startPage, targetDate });

  const choose = (value: When) => {
    setOwn(value === "date");
    if (plan) before.current = plan;
    if (value === "open") clear();
    else if (value === "date") until(plan?.targetDate ?? targetDateForDuration(from.startDate, 30));
    else until(targetDateForDuration(from.startDate, Number(value)));
  };

  const pace = plan && computeKhatmahPace(plan, currentPage, today);
  const days = pace ? Math.round(Math.abs(pace.daysAhead)) : 0;
  const date = plan && new Date(`${plan.targetDate}T00:00:00`).toLocaleDateString(isAr ? "ar-EG" : "en-GB", { day: "numeric", month: "long" });

  return (
    <>
      <p className="mt-6">
        <Sentence
          text={t("khatmah.want")}
          parts={{ when: <Pick label={t("khatmah.whenLabel")} value={when} options={WHENS.map((value) => ({ value, label: t(`khatmah.when.${value}`) }))} onChange={choose} /> }}
        />
      </p>
      {plan && when === "date" && (
        <input
          type="date"
          className="field mt-2 w-auto"
          aria-label={t("khatmah.day")}
          min={from.startDate}
          value={plan.targetDate}
          onChange={(event) => event.target.value >= from.startDate && until(event.target.value)}
        />
      )}
      {pace && !pace.isComplete && (
        <p className="mt-2 max-w-read">
          {pace.daysRemaining === 0
            ? t("khatmah.lastDay").replace("{pages}", count("page", pace.pagesRemaining))
            : `${t("khatmah.pace").replace("{pages}", count("page", pace.dailyPagesNeeded, true)).replace("{date}", date ?? "")} ${
                days === 0 ? t("khatmah.onTime") : t(pace.daysAhead > 0 ? "khatmah.ahead" : "khatmah.behind").replace("{days}", count("day", days, true))
              }`}
        </p>
      )}
      {pace?.isComplete && (
        <Certificate juz={null} read>
          {t("certificate.youRead")} {t("khatmah.amen")}
        </Certificate>
      )}
    </>
  );
}
