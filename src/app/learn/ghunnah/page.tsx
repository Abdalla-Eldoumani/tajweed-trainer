"use client";

import { Lesson } from "@/components/learn/Lesson";
import { Examples, Mistakes, Paragraph, Section } from "@/components/learn/parts";
import { useTranslation } from "@/lib/i18n";
import { curly, toArabicIndic } from "@/lib/utils";
import data from "@/data/content/ghunnah.json";

export default function GhunnahPage() {
  const { t, isAr } = useTranslation();
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const mistakes = t("module.commonMistakes");
  return (
    <Lesson
      id="ghunnah"
      title={isAr ? data.title_ar : data.title_en}
      other={isAr ? data.title_en : data.title_ar}
      intro={isAr ? data.introduction_ar : data.introduction}
      parts={[
        { id: "ghunnah-definition", title: t("ghunnah.definition") },
        ...data.rules.map(({ id, title_en, title_ar }) => ({ id, title: isAr ? title_ar : title_en })),
        { id: "ghunnah-prominence", title: t("ghunnah.ranking") },
        { id: "ghunnah-mistakes", title: mistakes },
      ]}
      sources={data.id}
    >
      <Section id="ghunnah-definition" title={t("ghunnah.definition")}>
        <Paragraph>{isAr ? data.definition_ar : data.definition}</Paragraph>
        <p className="mt-3">
          <strong className="font-bold" style={{ color: "var(--note-nose)" }}>
            {isAr ? data.duration_ar : curly(data.duration)}
          </strong>
        </p>
      </Section>

      {data.rules.map((rule) => (
        <Section key={rule.id} id={rule.id} title={isAr ? rule.title_ar : rule.title_en} other={isAr ? rule.title_en : rule.title_ar}>
          <Paragraph>{isAr ? rule.description_ar : rule.description}</Paragraph>
          <Examples examples={rule.examples} rule={rule.id} />
        </Section>
      ))}

      <Section id="ghunnah-prominence" title={t("ghunnah.ranking")}>
        <Paragraph>{isAr ? data.ghunnah_prominence_ranking_note_ar : data.ghunnah_prominence_ranking_note}</Paragraph>
        <ol className="mt-6 border-b border-line">
          {data.ghunnah_prominence_ranking.map((level) => (
            <li key={level.level} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 border-t border-line py-4 sm:grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)]">
              <span className="text-h3 tabular-nums">{num(level.level)}</span>
              <span>
                <span className="block font-bold">{isAr ? level.maratib_ar : level.maratib_en}</span>
                <span className="block text-soft">{isAr ? level.prominence_ar : level.prominence}</span>
              </span>
              <ul className="col-start-2 mt-1 sm:col-start-3 sm:mt-0">
                {(isAr ? level.contexts_ar : level.contexts).map((context) => (
                  <li key={context}>{context}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="ghunnah-mistakes" title={mistakes}>
        <Mistakes items={isAr ? data.common_mistakes_ar : data.common_mistakes} bare />
      </Section>
    </Lesson>
  );
}
