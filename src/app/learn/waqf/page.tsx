"use client";

import { Lesson } from "@/components/learn/Lesson";
import { Paragraph, Section, Sentences } from "@/components/learn/parts";
import { PlacedWords } from "@/components/learn/PlacedWords";
import { useTranslation } from "@/lib/i18n";
import { drawn } from "@/lib/quran-text";
import data from "@/data/content/waqf-symbols.json";

const HERE = data.symbols.filter((sign) => sign.in_app_mushaf);
const ELSEWHERE = data.symbols.filter((sign) => !sign.in_app_mushaf);

export default function WaqfPage() {
  const { t, isAr } = useTranslation();
  const name = (sign: { title_en: string; title_ar: string }) => (isAr ? sign.title_ar : sign.title_en);

  const signs = (list: typeof data.symbols) => (
    <ul className="mt-6 border-b border-line">
      {list.map((sign) => (
        <li
          key={sign.id}
          id={sign.id}
          className="grid scroll-mt-6 grid-cols-[4.5rem_minmax(0,1fr)] items-baseline gap-x-5 gap-y-2 border-t border-line py-5 md:grid-cols-[4.5rem_minmax(0,3fr)_minmax(0,2fr)]"
        >
          <span className="text-center font-letter text-[2.75rem] leading-[1.5]" lang="ar" dir="rtl">
            {sign.symbol}
          </span>
          <div>
            <h3 className="text-h3 font-bold">{name(sign)}</h3>
            <Paragraph className="mt-1">{isAr ? sign.description_ar : sign.description}</Paragraph>
          </div>
          {sign.example && sign.ref && (
            <div className="col-start-2 md:col-start-3 md:self-center">
              {sign.in_app_mushaf ? (
                <PlacedWords words={[{ text: sign.example, place: sign.ref }]} className="justify-center" />
              ) : (
                // The page fonts are of the newer printing, which doesn't have this sign.
                <p className="pt-6 text-center font-quran text-[3.25rem] leading-[2]" lang="ar" dir="rtl">
                  {drawn(sign.example)}
                </p>
              )}
            </div>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <Lesson
      id="waqf"
      title={isAr ? data.title_ar : data.title_en}
      other={isAr ? data.title_en : data.title_ar}
      intro={isAr ? data.introduction_ar : data.introduction}
      parts={[
        { id: "waqf-here", title: t("waqf.here") },
        { id: "waqf-elsewhere", title: t("waqf.elsewhere") },
        { id: "stopping-effects", title: t("waqf.stoppingEffects") },
      ]}
      sources={data.id}
      names={Object.fromEntries(data.symbols.map((sign) => [sign.id, name(sign)]))}
    >
      <Section id="waqf-here" title={t("waqf.here")}>
        {signs(HERE as typeof data.symbols)}
      </Section>
      <Section id="waqf-elsewhere" title={t("waqf.elsewhere")}>
        {signs(ELSEWHERE as typeof data.symbols)}
      </Section>
      <Section id="stopping-effects" title={t("waqf.stoppingEffects")}>
        <div className="max-w-read">
          <Sentences items={isAr ? data.stopping_effects_ar : data.stopping_effects} />
        </div>
      </Section>
    </Lesson>
  );
}
