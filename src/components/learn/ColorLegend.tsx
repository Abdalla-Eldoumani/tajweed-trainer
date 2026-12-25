"use client";

import Link from "next/link";
import {
  getColorForClass,
  getColorsByGroup,
  TAJWEED_GROUP_ORDER,
  type TajweedColor,
  type TajweedGroup,
} from "@/lib/tajweed-colors";
import { getLessonLinkForClass } from "@/lib/tajweed-rule-links";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { useTranslation } from "@/lib/i18n";

// No tafkheem: the API never marks it, so no letter has that colour.
const GROUP_LABEL: Partial<Record<TajweedGroup, string>> = {
  "ghunnah-idgham": "legend.group.ghunnahIdgham",
  madd: "legend.group.madd",
  qalqalah: "legend.group.qalqalah",
  "ikhfa-iqlab": "legend.group.ikhfaIqlab",
  "silent-laam": "legend.group.silentLaam",
};

// Two of the API's names for obligatory madd are the same rule in the same colour.
function withoutRepeats(colors: TajweedColor[]): TajweedColor[] {
  return colors.filter((c, i) => colors.findIndex((other) => other.hex === c.hex && other.nameAr === c.nameAr) === i);
}

// The name is in ink beside the colour, because most rule colours are too light to read.
function LegendEntry({ color }: { color: TajweedColor }) {
  const { isAr } = useTranslation();
  const lesson = getLessonLinkForClass(color.cssClass);
  const name = (
    <>
      <span
        className="size-3.5 shrink-0 self-center rounded-full"
        style={{ backgroundColor: `var(--tajweed-${color.cssClass})` }}
        aria-hidden="true"
      />
      {!isAr && <span>{color.nameEn}</span>}
      <span className={isAr ? "" : "font-arabic text-text-muted"} dir="rtl" lang="ar">
        {color.nameAr}
      </span>
    </>
  );
  const className = "inline-flex items-baseline gap-2 py-1.5 text-small";
  return lesson ? (
    <Link href={lesson} className={`${className} hover:underline underline-offset-4`}>
      {name}
    </Link>
  ) : (
    <span className={className}>{name}</span>
  );
}

/** The rules behind the colours in one verse. */
export function RulesInVerse({ tajweedHtml }: { tajweedHtml: string }) {
  const classes = new Set(Array.from(tajweedHtml.matchAll(/<tajweed class="?(\w+)/g), (m) => m[1]));
  const colors = [...classes].map(getColorForClass).filter((c) => c !== undefined);
  return (
    <ul className="flex flex-wrap gap-x-6">
      {colors.map((c) => (
        <li key={c.cssClass}>
          <LegendEntry color={c} />
        </li>
      ))}
    </ul>
  );
}

export function ColorLegend() {
  const { t } = useTranslation();
  const byGroup = getColorsByGroup();
  const groups = TAJWEED_GROUP_ORDER.filter((g) => GROUP_LABEL[g] && byGroup[g].length > 0);

  return (
    <section aria-label={t("common.colorLegend")}>
      <SectionHeading className="mb-4">{t("common.colorLegend")}</SectionHeading>
      <div className="space-y-4">
        {groups.map((group) => (
          <section key={group} aria-label={t(GROUP_LABEL[group]!)}>
            <h3 className="text-small font-bold">{t(GROUP_LABEL[group]!)}</h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6">
              {withoutRepeats(byGroup[group]).map((c) => (
                <li key={c.cssClass}>
                  <LegendEntry color={c} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}
