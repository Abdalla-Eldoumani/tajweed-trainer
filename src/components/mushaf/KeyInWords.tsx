"use client";

import { useTranslation } from "@/lib/i18n";
import type { Ink } from "@/lib/inks";

const COLOURS: [name: string, ink: Ink][] = [
  ["red", "hold45"],
  ["green", "nose"],
  ["blue", "heavy"],
  ["grey", "silent"],
];

/** The home page's four lines about the colours, small enough for the margin. */
export function KeyInWords() {
  const { t } = useTranslation();
  return (
    <dl className="space-y-3">
      {COLOURS.map(([name, ink]) => (
        <div key={name}>
          <dt className="font-bold" style={{ color: `var(--note-${ink})` }}>
            {t(`key.${name}`)}
          </dt>
          <dd>{t(`key.${name}.means`)}</dd>
        </div>
      ))}
    </dl>
  );
}
