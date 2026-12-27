"use client";

import { Lesson } from "@/components/learn/Lesson";
import { Examples, Letters, Mistakes, Paragraph, Section } from "@/components/learn/parts";
import { useTranslation } from "@/lib/i18n";
import data from "@/data/content/meem-sakinah.json";

export default function MeemSakinahPage() {
  const { t, isAr } = useTranslation();
  return (
    <Lesson
      id="meem-sakinah"
      title={isAr ? data.title_ar : data.title_en}
      other={isAr ? data.title_en : data.title_ar}
      intro={isAr ? data.introduction_ar : data.introduction}
      parts={data.rules.map(({ id, title_en, title_ar }) => ({ id, title: isAr ? title_ar : title_en }))}
      sources={data.id}
    >
      {data.rules.map((rule) => (
        <Section key={rule.id} id={rule.id} title={isAr ? rule.title_ar : rule.title_en} other={isAr ? rule.title_en : rule.title_ar}>
          <Paragraph>{isAr ? rule.description_ar : rule.description}</Paragraph>
          {rule.letters ? (
            <Letters letters={rule.letters} />
          ) : (
            <div className="mt-6">
              <h4 className="font-bold">{t("module.letters")}</h4>
              <Paragraph>{(isAr ? rule.letters_description_ar : rule.letters_description) ?? ""}</Paragraph>
            </div>
          )}
          <Examples examples={rule.examples} rule={rule.id} />
          <Mistakes items={isAr ? rule.common_mistakes_ar : rule.common_mistakes} />
        </Section>
      ))}
    </Lesson>
  );
}
