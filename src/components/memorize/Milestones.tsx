"use client";

import { useMemo, useState } from "react";
import { Pick, Sentence } from "@/components/ui/Sentence";
import { getCompletedJuz } from "@/lib/certificate";
import { useTranslation } from "@/lib/i18n";
import { TOTAL_JUZ } from "@/lib/navigation";
import { toArabicIndic } from "@/lib/utils";
import { Certificate } from "./Certificate";

const WHOLE = 0;

/** A picture of a juz that somebody knows from beginning to end, or of all thirty. Nothing before there is one. */
export function Milestones({ known }: { known: Set<string> }) {
  const { t, isAr } = useTranslation();
  const done = useMemo(() => getCompletedJuz(known), [known]);
  const [chosen, setChosen] = useState<number | null>(null);
  if (done.length === 0) return null;

  const options = done.length === TOTAL_JUZ ? [...done, WHOLE] : done;
  const juz = chosen !== null && options.includes(chosen) ? chosen : options[options.length - 1];
  const nameOf = (n: number) => (n === WHOLE ? t("certificate.wholeInside") : t("heart.juz").replace("{n}", isAr ? toArabicIndic(n) : String(n)));
  return (
    <Certificate juz={juz === WHOLE ? null : juz}>
      <Sentence
        text={t("certificate.youKnow")}
        parts={{
          juz: options.length > 1 ? <Pick label={t("heart.juzLabel")} value={juz} options={options.map((value) => ({ value, label: nameOf(value) }))} onChange={setChosen} /> : nameOf(juz),
        }}
      />
    </Certificate>
  );
}
