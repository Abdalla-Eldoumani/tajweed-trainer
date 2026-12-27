"use client";

import { useMemo, useState } from "react";
import { Pick, Sentence } from "@/components/ui/Sentence";
import { getCompletedJuz } from "@/lib/certificate";
import { useTranslation } from "@/lib/i18n";
import { toArabicIndic } from "@/lib/utils";
import { Certificate } from "./Certificate";

/** A picture of a juz that somebody knows from beginning to end. Nothing before there is one. */
export function Milestones({ known }: { known: Set<string> }) {
  const { t, isAr } = useTranslation();
  const done = useMemo(() => getCompletedJuz(known), [known]);
  const [chosen, setChosen] = useState<number | null>(null);
  if (done.length === 0) return null;

  const juz = chosen !== null && done.includes(chosen) ? chosen : done[done.length - 1];
  const nameOf = (n: number) => t("heart.juz").replace("{n}", isAr ? toArabicIndic(n) : String(n));
  return (
    <Certificate juz={juz}>
      <Sentence
        text={t("certificate.youKnow")}
        parts={{
          juz: done.length > 1 ? <Pick label={t("heart.juzLabel")} value={juz} options={done.map((value) => ({ value, label: nameOf(value) }))} onChange={setChosen} /> : nameOf(juz),
        }}
      />
    </Certificate>
  );
}
