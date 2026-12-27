"use client";

import { Lesson } from "@/components/learn/Lesson";
import { Examples, Letters, Mistakes, Mnemonic, Paragraph, Section } from "@/components/learn/parts";
import { useTranslation } from "@/lib/i18n";
import { toArabicIndic } from "@/lib/utils";
import data from "@/data/content/noon-sakinah-tanween.json";

export default function NoonSakinahPage() {
  const { t, isAr } = useTranslation();
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const table = data.summary_table;

  const parts = [
    ...data.rules.map(({ id, title_en, title_ar }) => ({ id, title: isAr ? title_ar : title_en })),
    { id: "noon-sakinah-table", title: t("module.quickReference") },
  ];
  const rows = [
    { rule: isAr ? "الإظهار" : "Izhar", letters: table.izhar_letters, count: table.izhar_count },
    { rule: isAr ? "الإدغام بغنّة" : "Idgham with ghunnah", letters: table.idgham_with_ghunnah_letters, count: 4 },
    { rule: isAr ? "الإدغام بلا غنّة" : "Idgham without ghunnah", letters: table.idgham_without_ghunnah_letters, count: 2 },
    { rule: isAr ? "الإقلاب" : "Iqlab", letters: table.iqlab_letters, count: table.iqlab_count },
    { rule: isAr ? "الإخفاء" : "Ikhfaa", letters: table.ikhfaa_letters, count: table.ikhfaa_count },
  ];

  return (
    <Lesson
      id="noon-sakinah"
      title={isAr ? data.title_ar : data.title_en}
      other={isAr ? data.title_en : data.title_ar}
      intro={isAr ? data.introduction_ar : data.introduction}
      parts={parts}
      sources={data.id}
    >
      {data.rules.map((rule) => (
        <Section key={rule.id} id={rule.id} title={isAr ? rule.title_ar : rule.title_en} other={isAr ? rule.title_en : rule.title_ar}>
          <Paragraph>{isAr ? rule.description_ar : rule.description}</Paragraph>
          {rule.description_detailed && (
            <Paragraph className="mt-3">{(isAr && rule.description_detailed_ar) || rule.description_detailed}</Paragraph>
          )}
          {rule.letters && rule.letters.length > 0 && <Letters letters={rule.letters} />}
          {rule.mnemonic_ar && <Mnemonic arabic={rule.mnemonic_ar} english={rule.mnemonic_en} />}
          {rule.examples && <Examples examples={rule.examples} rule={rule.id} />}
          {rule.subtypes?.map((sub) => (
            <Section key={sub.id} id={sub.id} nested title={isAr ? sub.title_ar : sub.title_en} other={isAr ? sub.title_en : sub.title_ar}>
              <Paragraph>{isAr ? sub.description_ar : sub.description}</Paragraph>
              <Letters letters={sub.letters} />
              <Examples examples={sub.examples} rule={sub.id} />
            </Section>
          ))}
          <Mistakes items={isAr ? rule.common_mistakes_ar : rule.common_mistakes} />
        </Section>
      ))}

      <Section id="noon-sakinah-table" title={t("module.quickReference")}>
        <Paragraph>{isAr ? table.description_ar : table.description}</Paragraph>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-ink text-start">
                <th className="py-2 pe-6 text-start font-bold">{t("module.rule")}</th>
                <th className="py-2 pe-6 text-start font-bold">{t("module.letters")}</th>
                <th className="py-2 text-end font-bold">{t("module.count")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ rule, letters, count }) => (
                <tr key={rule} className="border-b border-line">
                  <td className="py-2 pe-6">{rule}</td>
                  <td className="py-2 pe-6">
                    <bdi lang="ar" className="font-letter text-h3 leading-[1.6]">
                      {letters}
                    </bdi>
                  </td>
                  <td className="py-2 text-end tabular-nums">{num(count)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </Lesson>
  );
}
