"use client";

import { Lesson } from "@/components/learn/Lesson";
import { alone, LetterLine, Letters, Mistakes, Mnemonic, Paragraph, Section } from "@/components/learn/parts";
import { placedWord, PlacedWords } from "@/components/learn/PlacedWords";
import { useTranslation } from "@/lib/i18n";
import { toArabicIndic } from "@/lib/utils";
import data from "@/data/content/tafkheem-tarqeeq.json";

const { always_heavy: heavy, always_light: light, variable_letters: variable } = data;

export default function TafkheemTarqeeqPage() {
  const { t, isAr } = useTranslation();
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const mistakes = t("module.commonMistakes");
  const titles = (part: { title_en: string; title_ar: string }) => ({
    title: isAr ? part.title_ar : part.title_en,
    other: isAr ? part.title_en : part.title_ar,
  });
  // The mushaf leaves a heavy alif black, and colours a qaf with a sukoon for its bounce.
  const heavyRule = (black: boolean) => (black ? "heavy-plain" : "heavy");

  return (
    <Lesson
      id="tafkheem-tarqeeq"
      title={isAr ? data.title_ar : data.title_en}
      other={isAr ? data.title_en : data.title_ar}
      intro={isAr ? data.introduction_ar : data.introduction}
      parts={[
        { id: "always-heavy", title: titles(heavy).title },
        { id: "always-light", title: titles(light).title },
        { id: "variable-letters", title: titles(variable).title },
        { id: "tafkheem-mistakes", title: mistakes },
      ]}
      sources={data.id}
    >
      <Section id="always-heavy" {...titles(heavy)}>
        <Letters letters={heavy.letters} ink="heavy" bare />
        <Mnemonic arabic={heavy.mnemonic_ar} english={heavy.mnemonic_en} />

        <Section id="tafkheem-levels" nested title={t("tafkheem.levels")}>
          <ol className="mt-4 border-b border-line">
            {(isAr ? heavy.tafkheem_levels_ar : heavy.tafkheem_levels).map((level, i) => {
              const found = placedWord(level);
              return (
                <li
                  key={level}
                  className="grid grid-cols-[2rem_minmax(0,1fr)] items-baseline gap-x-3 border-t border-line py-3 sm:items-center sm:grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)]"
                >
                  <span className="text-h3 tabular-nums">{num(i + 1)}</span>
                  <Paragraph>{found?.before ?? level}</Paragraph>
                  {found && <PlacedWords words={[found.word]} rule={heavyRule(found.word.text.includes("قْ"))} className="col-start-2 justify-center sm:col-start-3" />}
                </li>
              );
            })}
          </ol>
          <Paragraph className="mt-4 text-soft">{isAr ? heavy.levels_note_ar : heavy.levels_note}</Paragraph>
        </Section>
      </Section>

      <Section id="always-light" {...titles(light)}>
        <Paragraph>{isAr ? light.description_ar : light.description}</Paragraph>
        <LetterLine>{light.letters}</LetterLine>
        <Paragraph className="mt-3">{isAr ? light.note_ar : light.note}</Paragraph>
      </Section>

      <Section id="variable-letters" {...titles(variable)}>
        <ul className="border-b border-line">
          {variable.letters.map((letter) => (
            <li key={letter.arabic} className="grid gap-x-10 gap-y-4 border-t border-line py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div className="flex gap-5">
                <span className="w-12 text-center font-letter text-[3.5rem] leading-[1.3]" lang="ar">
                  {alone(letter.arabic)}
                </span>
                <div>
                  <h3 className="text-h3 font-bold">{isAr ? letter.name_ar : letter.name_en}</h3>
                  <Paragraph className="mt-1">{isAr ? letter.rule_ar : letter.rule}</Paragraph>
                </div>
              </div>
              <div className="grid grid-cols-2 items-end">
                {[
                  { line: letter.heavy_example, rule: heavyRule(letter.arabic === "ا") },
                  { line: letter.light_example, rule: "light" },
                ].map(({ line, rule }) => {
                  const found = placedWord(line);
                  return found && <PlacedWords key={line} words={[found.word]} rule={rule} lastOnly className="justify-center" />;
                })}
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="tafkheem-mistakes" title={mistakes}>
        <Mistakes items={isAr ? data.common_mistakes_ar : data.common_mistakes} bare />
      </Section>
    </Lesson>
  );
}
