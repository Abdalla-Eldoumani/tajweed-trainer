"use client";

import Link from "next/link";
import type { InkedPart } from "@/lib/glyphs";
import { useTranslation } from "@/lib/i18n";
import { useNoteText } from "@/lib/note-text";
import { INK_LESSONS, ruleFor } from "@/lib/rules";

/** What to do with each coloured letter of a word, and the rule's name with its lesson where the name is known. */
export function WordRules({ parts }: { parts: readonly InkedPart[] }) {
  const { t, isAr } = useTranslation();
  const noteText = useNoteText();

  // Two letters with the same ink and the same rule are said once.
  const rows = new Map<string, { part: InkedPart; ids: string[] }>();
  for (const part of parts) if (part.ink !== "plain") rows.set(`${part.ink} ${part.rules.join(" ")}`, { part, ids: part.rules });
  if (rows.size === 0) return <p className="text-soft">{t("read.noColour")}</p>;

  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-1">
      {[...rows].map(([key, { part, ids }]) => {
        const rules = ids.flatMap((id) => ruleFor(id) ?? []);
        const lesson = part.ink === "plain" ? undefined : INK_LESSONS[part.ink];
        return (
          <div key={key} className="col-span-2 grid grid-cols-subgrid items-baseline">
            <dt className="font-medium" style={{ color: `var(--note-${part.ink})` }}>
              {noteText(part)}
            </dt>
            <dd>
              {rules.map((rule, i) => {
                const name = isAr ? rule.nameAr : rule.nameEn;
                return (
                  <span key={rule.id}>
                    {i > 0 && (isAr ? "، " : ", ")}
                    {rule.lesson ? (
                      <Link href={rule.lesson} className="link">
                        {name}
                      </Link>
                    ) : (
                      name
                    )}
                  </span>
                );
              })}
              {rules.length === 0 && lesson && (
                <Link href={lesson} className="link">
                  {t("read.theLesson")}
                </Link>
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
