"use client";

import { useState } from "react";
import { Hold } from "@/components/learn/Hold";
import { Lesson } from "@/components/learn/Lesson";
import { alone, Examples, Paragraph, Section } from "@/components/learn/parts";
import { Button } from "@/components/ui/Button";
import { beatsOf, beatsPhrase } from "@/lib/beats";
import { useTranslation } from "@/lib/i18n";
import type { Ink } from "@/lib/inks";
import { curly, toArabicIndic } from "@/lib/utils";
import data from "@/data/content/madd-rules.json";

const INKS: Record<string, Ink> = {
  "madd-tabeeee": "hold2",
  "madd-muttasil": "hold45",
  "madd-munfasil": "hold45",
  "madd-arid": "hold246",
  "madd-lazim": "hold6",
  "madd-badal": "hold2",
  "madd-leen": "hold246",
};
// The order of the table's rows, to give each its ink.
const TABLE_INKS: Record<string, Ink> = {
  natural: "hold2",
  connected_hamzah: "hold45",
  separated_hamzah: "hold45",
  temporary_sukoon: "hold246",
  permanent_sukoon: "hold6",
  preceded_hamzah: "hold2",
  soft_letters: "hold246",
};
// Lengths of a beat in ms. The second is the book's.
const PACES = [400, 500, 650, 800, 1000];

export default function MaddPage() {
  const { t, isAr } = useTranslation();
  const [pace, setPace] = useState(1);
  const seconds = String(PACES[pace] / 1000);

  const parts = [
    { id: "madd-letters", title: t("madd.letters") },
    { id: "madd-beat", title: t("madd.beat") },
    ...data.types.map(({ id, title_en, title_ar }) => ({ id, title: isAr ? title_ar : title_en })),
    { id: "madd-table", title: t("madd.summaryTable") },
  ];

  return (
    <Lesson
      id="madd"
      title={isAr ? data.title_ar : data.title_en}
      other={isAr ? data.title_en : data.title_ar}
      intro={isAr ? data.introduction_ar : data.introduction}
      parts={parts}
      sources={data.id}
    >
      <Section id="madd-letters" title={t("madd.letters")}>
        <ul className="flex flex-wrap gap-x-14 gap-y-4">
          {data.madd_letters.map((letter) => (
            <li key={letter.arabic} className="flex items-center gap-4">
              <span className="font-letter text-[3.5rem] leading-[1.5]" lang="ar">
                {alone(letter.arabic)}
              </span>
              <span>
                <span className="block font-bold">{isAr ? letter.name_ar : letter.name_en}</span>
                <span className="block text-soft">{isAr ? letter.condition_ar : letter.condition}</span>
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="madd-beat" title={t("madd.beat")}>
        <Paragraph>{t("madd.beatText")}</Paragraph>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 print:hidden">
          <Button variant="outline" onClick={() => setPace(pace + 1)} disabled={pace === PACES.length - 1}>
            {t("madd.slower")}
          </Button>
          <Button variant="outline" onClick={() => setPace(pace - 1)} disabled={pace === 0}>
            {t("madd.faster")}
          </Button>
          <p aria-live="polite">{t("madd.pace").replace("{n}", isAr ? toArabicIndic(seconds).replace(".", "٫") : seconds)}</p>
        </div>
      </Section>

      {data.types.map((type) => {
        const beats = beatsOf(type.beats);
        const kinds = type.subtypes ?? [];
        const plain = type.examples.filter((example) => !kinds.some((kind) => kind.example_arabic === example.arabic));
        return (
          <Section key={type.id} id={type.id} title={isAr ? type.title_ar : type.title_en} other={isAr ? type.title_en : type.title_ar}>
            <p className="mb-2 text-h3 print:break-after-avoid">
              <strong className="font-bold" style={{ color: `var(--note-${INKS[type.id]})` }}>
                {beatsPhrase(beats, isAr)}
              </strong>
              <span className="text-soft">
                {isAr ? "، " : ", "}
                {isAr ? type.obligation_ar : type.obligation.replace(/^./, (first) => first.toLowerCase())}
              </span>
            </p>
            <Paragraph>{isAr ? type.description_ar : type.description}</Paragraph>
            <Hold beats={beats} ink={INKS[type.id]} pace={PACES[pace]} explain={type.order === 1} />
            {plain.length > 0 && <Examples examples={plain} rule={type.id} />}
            {kinds.map((kind) => (
              <Section key={kind.id} id={kind.id} nested title={isAr ? kind.title_ar : kind.title_en} other={isAr ? kind.title_en : kind.title_ar}>
                <Paragraph>{isAr ? kind.description_ar : kind.description}</Paragraph>
                <Examples examples={type.examples.filter((example) => example.arabic === kind.example_arabic)} rule={type.id} />
              </Section>
            ))}
          </Section>
        );
      })}

      <Section id="madd-table" title={t("madd.summaryTable")}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-ink">
                <th className="py-2 pe-6 text-start font-bold">{t("madd.type")}</th>
                <th className="py-2 pe-6 text-start font-bold">{t("madd.beats")}</th>
                <th className="py-2 text-start font-bold">{t("madd.trigger")}</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(data.summary_table).map(([key, row]) => (
                <tr key={key} className="border-b border-line align-baseline">
                  <td className="py-2 pe-6">{curly(isAr ? row.type_ar : row.type)}</td>
                  <td className="whitespace-nowrap py-2 pe-6 font-bold" style={{ color: `var(--note-${TABLE_INKS[key]})` }}>
                    {beatsPhrase(beatsOf(row.beats), isAr)}
                  </td>
                  <td className="py-2">{isAr ? row.trigger_ar : row.trigger}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </Lesson>
  );
}
