"use client";

import { Lesson } from "@/components/learn/Lesson";
import { Examples, LetterLine, Mnemonic, Paragraph, Section } from "@/components/learn/parts";
import { PlacedWords } from "@/components/learn/PlacedWords";
import { useTranslation } from "@/lib/i18n";
import data from "@/data/content/laam-raa-rules.json";

const [ARTICLE, NAME, RAA] = data.sections;

interface Case {
  condition: string;
  condition_ar: string;
  example: string;
  ref: string;
  note: string;
  note_ar: string;
}

export default function LaamRaaPage() {
  const { t, isAr } = useTranslation();
  const titles = (part: { title_en: string; title_ar: string }) => ({
    title: isAr ? part.title_ar : part.title_en,
    other: isAr ? part.title_en : part.title_ar,
  });
  const raa = [
    { id: "raa-heavy", title: t("laamRaa.heavyRaa"), rule: "heavy", cases: RAA.tafkheem_cases as Case[] },
    { id: "raa-light", title: t("laamRaa.lightRaa"), rule: "light", cases: RAA.tarqeeq_cases as Case[] },
  ];

  return (
    <Lesson
      id="laam-raa"
      title={isAr ? data.title_ar : data.title_en}
      other={isAr ? data.title_en : data.title_ar}
      intro={isAr ? data.introduction_ar : data.introduction}
      parts={data.sections.map((part) => ({ id: part.id, title: titles(part).title }))}
      sources={data.id}
    >
      <Section id={ARTICLE.id} {...titles(ARTICLE)}>
        <Paragraph>{isAr ? ARTICLE.description_ar : ARTICLE.description}</Paragraph>
        {ARTICLE.subtypes!.map((kind) => (
          <Section key={kind.id} id={kind.id} nested {...titles(kind)}>
            <Paragraph>{isAr ? kind.description_ar : kind.description}</Paragraph>
            <h4 className="mt-6 font-bold">{t("module.letters")}</h4>
            <LetterLine>{kind.letters}</LetterLine>
            {kind.mnemonic_ar && <Mnemonic arabic={kind.mnemonic_ar} />}
            <Examples examples={kind.examples} rule={kind.id} />
            <PlacedWords
              words={kind.example_words.map((text, i) => ({ text, place: kind.example_refs[i] }))}
              rule={kind.id}
              className="mt-4 border-b border-line pb-3"
            />
          </Section>
        ))}
      </Section>

      <Section id={NAME.id} {...titles(NAME)}>
        <Paragraph>{isAr ? NAME.description_ar : NAME.description}</Paragraph>
        {NAME.rules!.map((rule, i) => (
          <div key={rule.condition} className="mt-8 border-t border-line pt-5">
            <h3 className="text-h3 font-bold">{isAr ? rule.result_ar : rule.result}</h3>
            <Paragraph className="mb-3 mt-1">{isAr ? rule.condition_ar : rule.condition}</Paragraph>
            <PlacedWords
              words={rule.examples.map((text, k) => ({ text, place: rule.refs[k] }))}
              rule={i === 0 ? "heavy" : "light"}
              lastOnly
            />
          </div>
        ))}
      </Section>

      <Section id={RAA.id} {...titles(RAA)}>
        <Paragraph>{isAr ? RAA.description_ar : RAA.description}</Paragraph>
        {raa.map(({ id, title, rule, cases }) => (
          <Section key={id} id={id} nested title={title}>
            <ul className="mt-5 border-b border-line">
              {cases.map((own) => (
                <li key={own.condition} className="grid items-center gap-x-10 border-t border-line py-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                  <PlacedWords words={[{ text: own.example, place: own.ref }]} rule={rule} lastOnly className="justify-center" />
                  <div>
                    <p className="font-bold">{isAr ? own.condition_ar : own.condition}</p>
                    <Paragraph>{isAr ? own.note_ar : own.note}</Paragraph>
                  </div>
                </li>
              ))}
            </ul>
          </Section>
        ))}
      </Section>
    </Lesson>
  );
}
