"use client";

import type { CSSProperties } from "react";
import { PageFont, usePageFonts } from "@/components/quran/PageFont";
import { useSettings } from "@/hooks/useSettings";
import { useTranslation } from "@/lib/i18n";
import { THEMES } from "@/lib/inks";
import { pageFamily } from "@/lib/page-font";
import { quotedVerse } from "@/lib/quoted-verses";
import { cn } from "@/lib/utils";

// The last word of al-Fatihah has four of the inks.
const VERSE = quotedVerse("1:7")!;
const WORD = VERSE.words.length - 2;
const PAGES = [VERSE.page];

/** The papers, each with a word on it in its own inks. */
export function Papers() {
  const { t } = useTranslation();
  const { settings, updateSettings } = useSettings();
  const shown = usePageFonts(PAGES);
  const { glyph, width } = VERSE.words[WORD];

  return (
    <fieldset>
      <legend className="sr-only">{t("settings.paper")}</legend>
      <PageFont page={VERSE.page} />
      <div className="grid gap-2 sm:grid-cols-5 sm:gap-3">
        {THEMES.map((theme) => {
          const chosen = settings.theme === theme;
          return (
            <label key={theme} className="cursor-pointer">
              <input type="radio" name="paper" value={theme} checked={chosen} onChange={() => updateSettings({ theme })} className="peer sr-only" />
              <span
                data-theme={theme}
                aria-hidden="true"
                className={cn(
                  "flex h-16 items-center justify-between border bg-paper px-4 text-ink outline-offset-[3px] peer-focus-visible:outline peer-focus-visible:outline-2 sm:h-32 sm:flex-col-reverse sm:justify-center sm:gap-6 sm:px-0",
                  chosen ? "border-[3px] border-ink" : "border-soft",
                )}
              >
                <span className={cn(chosen && "font-bold")}>{t(`settings.paper.${theme}`)}</span>
                <span className="q-word -mt-5 text-[1.95rem] sm:-mt-1" dir="rtl" style={{ width: `${width}em` }}>
                  {shown === "glyphs" && (
                    // The page's own rule goes by the paper of the whole site.
                    <span className={`q-glyph ${pageFamily(VERSE.page)}`} style={{ fontPalette: `--${pageFamily(VERSE.page)}-full-${theme}` } as CSSProperties}>
                      {glyph}
                    </span>
                  )}
                  {shown === "text" && <span className="q-text-version ink-full" dangerouslySetInnerHTML={{ __html: VERSE.markup[WORD] }} />}
                </span>
              </span>
              <span className="sr-only">{t(`settings.paper.${theme}`)}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
