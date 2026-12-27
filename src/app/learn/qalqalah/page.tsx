"use client";

import { Lesson } from "@/components/learn/Lesson";
import { Examples, Letters, Mistakes, Mnemonic, Paragraph, Section } from "@/components/learn/parts";
import { useTranslation } from "@/lib/i18n";
import data from "@/data/content/qalqalah.json";

export default function QalqalahPage() {
  const { t, isAr } = useTranslation();
  const mistakes = t("module.commonMistakes");
  return (
    <Lesson
      id="qalqalah"
      title={isAr ? data.title_ar : data.title_en}
      other={isAr ? data.title_en : data.title_ar}
      intro={isAr ? data.introduction_ar : data.introduction}
      parts={[
        { id: "qalqalah-letters", title: t("qalqalah.fiveLetters") },
        ...data.levels.map(({ id, title_en, title_ar }) => ({ id, title: isAr ? title_ar : title_en })),
        { id: "qalqalah-mistakes", title: mistakes },
      ]}
      sources={data.id}
    >
      <Section id="qalqalah-letters" title={t("qalqalah.fiveLetters")}>
        <Letters letters={data.letters} ink="bounce" bare />
        <div id="qalqalah-mnemonic" className="scroll-mt-6">
          <Mnemonic arabic={data.mnemonic_ar} english={data.mnemonic_en} />
        </div>
      </Section>

      {data.levels.map((level) => (
        <Section key={level.id} id={level.id} title={isAr ? level.title_ar : level.title_en} other={isAr ? level.title_en : level.title_ar}>
          <Paragraph>{isAr ? level.description_ar : level.description}</Paragraph>
          <Examples examples={level.examples} rule={level.id} />
        </Section>
      ))}

      <Section id="qalqalah-mistakes" title={mistakes}>
        <Mistakes items={isAr ? data.common_mistakes_ar : data.common_mistakes} bare />
      </Section>
    </Lesson>
  );
}
