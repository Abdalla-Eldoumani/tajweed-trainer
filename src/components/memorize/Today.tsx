"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { Sentence } from "@/components/ui/Sentence";
import { useMemorizationReviews } from "@/hooks/useMemorizationReviews";
import { useProgress } from "@/hooks/useProgress";
import { useSettings } from "@/hooks/useSettings";
import { useCount } from "@/lib/count";
import { useTranslation } from "@/lib/i18n";
import { setJournalGoals } from "@/lib/storage";
import { toArabicIndic } from "@/lib/utils";

const localDay = () => new Date().toLocaleDateString("en-CA");

/** What there is to go over today, and what somebody wants to get done. */
export function Today({ known }: { known: Set<string> }) {
  const { t, isAr, lang } = useTranslation();
  const count = useCount();
  const { composeToday, reviews } = useMemorizationReviews();
  const { settings } = useSettings();
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));

  const { order, dueTotal, counts } = useMemo(() => composeToday(known), [composeToday, known]);
  const held = dueTotal - order.length;
  const cap = settings.newVerseCap ?? 5;

  // Only the new ones are held back, so the rest of the session is what's due of the others.
  const mix = [
    ["heart.mixFirst", counts.new - held],
    ["heart.mixLately", counts.recent],
    ["heart.mixLong", counts.consolidated],
  ].flatMap(([key, n]) => (Number(n) > 0 ? [t(String(key)).replace("{n}", num(Number(n)))] : []));

  const nextDay = useMemo(() => {
    const days = [...known].map((key) => reviews[key]?.nextDueDate).filter((day) => !!day);
    return days.length > 0 ? days.reduce((first, day) => (day < first ? day : first)) : null;
  }, [known, reviews]);
  const change = (
    <Link href="/settings#revision" className="link">
      {t("heart.changeCap")}
    </Link>
  );

  return (
    <div className="mt-8 border-y border-ink py-4">
      {order.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-3">
          <div className="max-w-read">
            <p className="font-bold">
              {t("heart.today")
                .replace("{verses}", count("verse", order.length))
                .replace("{mix}", mix.length > 0 ? `${isAr ? "، " : ": "}${new Intl.ListFormat(lang === "ar" ? "ar" : "en-GB").format(mix)}` : "")}
            </p>
            {held > 0 && (
              <p>
                {t("heart.more").replace("{verses}", count("verse", held)).replace("{cap}", num(cap))} {change}
              </p>
            )}
          </div>
          <ButtonLink href="/memorize/revise">{t("practice.goOver")}</ButtonLink>
        </div>
      ) : (
        <p>
          {held > 0 ? t("heart.newDone").replace("{verses}", count("verse", held)) : t("heart.nothingDue")}{" "}
          {held > 0 ? change : nextDay && t("heart.nextDue").replace("{date}", dayName(nextDay, lang))}
        </p>
      )}
      <Goals />
    </div>
  );
}

const dayName = (day: string, lang: string) => new Date(`${day}T00:00:00`).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", { day: "numeric", month: "long" });

const NOTHING = { memorizeGoal: 0, reviseGoal: 0, memorized: 0, revised: 0 };

function Goals() {
  const { t, isAr } = useTranslation();
  const { progress } = useProgress();
  const today = localDay();
  const { memorizeGoal, reviseGoal, memorized, revised } = progress.sessionJournal?.[today] ?? NOTHING;
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const field = (label: string, value: number, save: (goal: number) => void) => <GoalField key={value} label={t(label)} value={value} onSave={save} />;

  return (
    <p className="mt-3">
      <Sentence
        text={t("heart.goals")}
        parts={{
          learn: field("heart.goalLearn", memorizeGoal, (goal) => setJournalGoals(today, { memorizeGoal: goal, reviseGoal })),
          revise: field("heart.goalRevise", reviseGoal, (goal) => setJournalGoals(today, { memorizeGoal, reviseGoal: goal })),
        }}
      />{" "}
      {memorizeGoal + reviseGoal + memorized + revised > 0 && t("heart.soFar").replace("{learned}", num(memorized)).replace("{revised}", num(revised))}
    </p>
  );
}

/** A number inside a sentence. It's kept when somebody leaves it. */
function GoalField({ label, value, onSave }: { label: string; value: number; onSave: (goal: number) => void }) {
  const [typed, setTyped] = useState(String(value));
  const save = () => {
    const goal = Math.min(300, Math.max(0, Math.floor(Number(typed)) || 0));
    setTyped(String(goal));
    if (goal !== value) onSave(goal);
  };
  return (
    <input
      type="number"
      inputMode="numeric"
      min={0}
      max={300}
      className="pick w-[2.2em]"
      aria-label={label}
      value={typed}
      onChange={(event) => setTyped(event.target.value)}
      onFocus={(event) => event.target.select()}
      onBlur={save}
      onKeyDown={(event) => event.key === "Enter" && save()}
    />
  );
}
