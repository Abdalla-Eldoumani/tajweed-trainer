"use client";

import { Lesson } from "@/components/learn/Lesson";
import { alone, Paragraph, Section } from "@/components/learn/parts";
import { Mouth, type MouthLetters } from "@/components/learn/mouth/Mouth";
import { Places, type Place } from "@/components/learn/mouth/Places";
import { UpperJaw } from "@/components/learn/mouth/UpperJaw";
import { useTranslation } from "@/lib/i18n";
import { curly, toArabicIndic } from "@/lib/utils";
import type { ArabicLetter } from "@/lib/types";
import data from "@/data/content/makharij.json";

interface Region {
  id: string;
  title_en: string;
  title_ar: string;
  description: string;
  description_ar: string;
  letters?: ArabicLetter[];
  sub_points?: Place[];
}

const REGIONS = Object.fromEntries((data.regions as Region[]).map((region) => [region.id, region]));
const PLACES = Object.fromEntries((data.regions as Region[]).flatMap((region) => region.sub_points ?? []).map((place) => [place.id, place]));

type Spot = Omit<MouthLetters, "letters">;
const lettersAt = (spots: Spot[]): MouthLetters[] =>
  spots.map((spot) => ({ ...spot, letters: PLACES[spot.place].letters.map(({ arabic }) => alone(arabic)) }));

const THROAT = lettersAt([
  { place: "adna-halq", at: [1010, 815], to: [[918, 800]] },
  { place: "wasat-halq", at: [1010, 1090], to: [[916, 1076]] },
  { place: "aqsa-halq", at: [1010, 1378], to: [[800, 1364]] },
]);
const BACK_OF_TONGUE = lettersAt([
  { place: "wasat-lisan", at: [576, 330], to: [[580, 446]] },
  { place: "aqsa-lisan-2", at: [724, 330], to: [[728, 478]] },
  { place: "aqsa-lisan-1", at: [840, 330], to: [[836, 592]] },
]);
const TIP_OF_TONGUE = lettersAt([
  { place: "taraf-lisan-raa", at: [660, 500], to: [[388, 480]] },
  { place: "taraf-lisan-noon", at: [660, 566], to: [[354, 536]] },
  { place: "taraf-lisan-upper-teeth", at: [660, 706], to: [[334, 586]] },
  { place: "taraf-lisan-teeth-edge", at: [660, 774], to: [[284, 656]] },
  { place: "taraf-lisan-lower-teeth", at: [660, 842], to: [[322, 706]] },
]);
const LIPS = lettersAt([
  { place: "both-lips", at: [40, 625], to: [[172, 612]] },
  { place: "inner-lower-lip", at: [40, 740], to: [[248, 662]] },
]);
const FROM_BELOW = lettersAt([
  { place: "adna-hafat-lisan", at: [400, 372], to: [[400, 148]] },
  { place: "hafat-lisan", at: [400, 500], to: [[578, 430], [222, 430]] },
]);

const GROUPS = [
  { places: ["aqsa-lisan-1", "aqsa-lisan-2", "wasat-lisan"], figure: "back" },
  { places: ["hafat-lisan", "adna-hafat-lisan"], figure: "below" },
  {
    places: ["taraf-lisan-noon", "taraf-lisan-raa", "taraf-lisan-upper-teeth", "taraf-lisan-teeth-edge", "taraf-lisan-lower-teeth"],
    figure: "tip",
  },
] as const;

export default function MakharijPage() {
  const { t, isAr } = useTranslation();
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const placeName = (id: string) => curly(isAr ? PLACES[id].title_ar : PLACES[id].title_en);
  const says = (id: string) =>
    t("makharij.diagramAlt").replace(
      "{region}",
      `${PLACES[id].letters.map((letter) => (isAr ? letter.name_ar : letter.name_en)).join(isAr ? "، " : ", ")}: ${placeName(id)}`,
    );
  const regionProps = (id: string) => {
    const region = REGIONS[id];
    return { id, title: isAr ? region.title_ar : region.title_en, other: isAr ? region.title_en : region.title_ar };
  };
  const description = (id: string) => <Paragraph>{isAr ? REGIONS[id].description_ar : REGIONS[id].description}</Paragraph>;

  const label = (key: string, x: number, y: number, end = false) => (
    <text x={x} y={y} fontSize="52" textAnchor={end ? "end" : "middle"} className="fill-ink">
      {t(`makharij.part.${key}`)}
    </text>
  );

  return (
    <Lesson
      id="makharij"
      title={isAr ? data.title_ar : data.title_en}
      other={isAr ? data.title_en : data.title_ar}
      intro={isAr ? data.introduction_ar : data.introduction}
      parts={data.regions.map(({ id, title_en, title_ar }) => ({ id, title: isAr ? title_ar : title_en }))}
      sources={data.id}
    >
      <p className="mt-3 text-soft">
        {t("makharij.totals").replace("{points}", num(data.total_points)).replace("{letters}", num(data.total_letters))}
      </p>

      <Section {...regionProps("al-jawf")}>
        {description("al-jawf")}
        <div className="mt-8 grid items-center gap-x-14 gap-y-6 md:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
          <Mouth
            view={[-110, -60, 1190, 1560]}
            place="al-jawf"
            label={t("makharij.diagramAlt").replace("{region}", regionProps("al-jawf").title)}
          >
            <g className="fill-paper font-letter" fontSize="84" textAnchor="middle" aria-hidden="true">
              <text x="704" y="578">ا</text>
              <text x="604" y="552">و</text>
              <text x="490" y="560">{alone("ي")}</text>
            </g>
            <g aria-hidden="true">
              {label("nose", 262, 214)}
              {label("tongue", 640, 860)}
              {label("throat", 1008, 1010)}
              {label("lips", 104, 672, true)}
              {label("teeth", 104, 500, true)}
              {label("palate", 1002, 440)}
              <path d="M118 488L262 600M914 432L828 540" fill="none" strokeWidth="1" vectorEffect="non-scaling-stroke" className="stroke-ink" />
            </g>
          </Mouth>
          <ul className="border-b border-line">
            {REGIONS["al-jawf"].letters!.map((letter) => (
              <li key={letter.arabic} className="flex items-center gap-5 border-t border-line py-3">
                <span className="w-12 text-center font-letter text-[2.75rem] leading-[1.5]" lang="ar">
                  {alone(letter.arabic)}
                </span>
                <span>
                  <span className="block font-bold">{isAr ? letter.name_ar : letter.name_en}</span>
                  <span className="block text-soft">{isAr ? letter.condition_ar : letter.condition}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section {...regionProps("al-halq")}>
        {description("al-halq")}
        <Places
          places={REGIONS["al-halq"].sub_points!}
          figure={(place, choose) => (
            <Mouth view={[470, 640, 640, 840]} place={place} letters={THROAT} onSelect={choose} letterSize={54} label={says(place)} className="mx-auto max-w-[min(26rem,40vh)] md:max-w-[26rem]" />
          )}
        />
      </Section>

      <Section {...regionProps("al-lisan")}>
        {description("al-lisan")}
        {GROUPS.map(({ places, figure }) => (
          <Places
            key={figure}
            places={places.map((id) => PLACES[id])}
            figure={(place, choose) =>
              figure === "below" ? (
                <UpperJaw
                  place={place}
                  letters={FROM_BELOW}
                  onSelect={choose}
                  label={t("makharij.belowAlt").replace("{region}", placeName(place))}
                  front={t("makharij.part.frontTeeth")}
                  side={t("makharij.part.molars")}
                />
              ) : figure === "back" ? (
                <Mouth view={[300, 250, 660, 640]} place={place} letters={BACK_OF_TONGUE} onSelect={choose} letterSize={54} label={says(place)} />
              ) : (
                <Mouth view={[150, 420, 640, 480]} place={place} letters={TIP_OF_TONGUE} onSelect={choose} letterSize={50} label={says(place)} />
              )
            }
          />
        ))}
      </Section>

      <Section {...regionProps("ash-shafataan")}>
        {description("ash-shafataan")}
        <Places
          places={REGIONS["ash-shafataan"].sub_points!}
          figure={(place, choose) => (
            <Mouth view={[-60, 440, 540, 440]} place={place} letters={LIPS} onSelect={choose} letterSize={50} label={says(place)} />
          )}
        />
      </Section>

      <Section {...regionProps("al-khayshoom")}>
        {description("al-khayshoom")}
        <div className="mt-8 grid items-center gap-x-14 gap-y-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <Mouth
            view={[0, -50, 960, 740]}
            place="al-khayshoom"
            label={t("makharij.diagramAlt").replace("{region}", regionProps("al-khayshoom").title)}
          >
            <g className="fill-paper font-letter" fontSize="110" textAnchor="middle" aria-hidden="true">
              <text x="640" y="240">ن</text>
              <text x="490" y="220">م</text>
            </g>
          </Mouth>
          <ul className="border-b border-line">
            {REGIONS["al-khayshoom"].letters!.map((letter) => (
              <li key={letter.arabic} className="flex items-center gap-5 border-t border-line py-3">
                <span className="w-12 text-center font-letter text-[2.75rem] leading-[1.5]" lang="ar">
                  {letter.arabic}
                </span>
                <span>{isAr ? letter.name_ar : letter.name_en}</span>
              </li>
            ))}
          </ul>
        </div>
      </Section>
    </Lesson>
  );
}
