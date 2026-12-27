"use client";

import { Button } from "@/components/ui/Button";
import { Check } from "@/components/ui/Check";
import { Sentence } from "@/components/ui/Sentence";
import { useMemorization } from "@/hooks/useMemorization";
import { useReader } from "@/hooks/useReader";
import { useSettings } from "@/hooks/useSettings";
import { useTranslation } from "@/lib/i18n";
import { INKS } from "@/lib/inks";
import { RULES } from "@/lib/rules";
import { KeyInWords } from "./KeyInWords";

interface ReaderMenuProps {
  page: number;
  surahName: string;
  onPlaySurah: () => void;
}

/** Everything about the page that isn't in the row above it. */
export function ReaderMenu({ page, surahName, onPlaySurah }: ReaderMenuProps) {
  const { t, isAr } = useTranslation();
  const { settings, updateSettings } = useSettings();
  const { count, mounted } = useMemorization();
  const reader = useReader();
  const bookmarks = settings.mushafBookmarks ?? [];
  const only = (name: string) => t("read.onlyRule").replace("{rule}", name);

  const bookmark = (on: boolean) =>
    updateSettings({ mushafBookmarks: on ? [...bookmarks, page].sort((a, b) => a - b) : bookmarks.filter((own) => own !== page) });

  return (
    <div className="space-y-6">
      <section>
        <p className="leading-loose">
          <Sentence
            text={t("read.colour")}
            parts={{
              rule: (
                <select className="pick" aria-label={t("mushaf.drill")} value={reader.only} onChange={(event) => reader.set({ only: event.target.value })}>
                  <option value="">{t("read.everyRule")}</option>
                  <optgroup label={t("read.byInk")}>
                    {INKS.map((ink) => (
                      <option key={ink} value={ink}>
                        {t(`read.only.${ink}`)}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label={t("read.byName")}>
                    {RULES.filter(({ id }) => id !== "madda_obligatory").map(({ id, nameEn, nameAr }) => (
                      <option key={id} value={id}>
                        {only(isAr ? nameAr : nameEn)}
                      </option>
                    ))}
                  </optgroup>
                </select>
              ),
            }}
          />
        </p>
        <Check checked={reader.follow} onChange={(follow) => reader.set({ follow })}>
          {t("read.follow")}
        </Check>
        <Check className="md:hidden" checked={!!settings.mushafPrinted} onChange={(mushafPrinted) => updateSettings({ mushafPrinted })}>
          {t("read.printed")}
        </Check>
        <Check checked={bookmarks.includes(page)} onChange={bookmark}>
          {t("mushaf.bookmarkAdd")}
        </Check>
        <Button variant="ghost" onClick={onPlaySurah}>
          {t("read.playSurah").replace("{surah}", surahName)}
        </Button>
      </section>

      <section>
        <h3 className="mb-1 text-h3 font-bold">{t("read.byHeart")}</h3>
        <Check checked={reader.coverPage} onChange={(coverPage) => reader.set({ coverPage })} hint={t("read.coverPageHint")}>
          {t("read.coverPage")}
        </Check>
        <Check
          checked={reader.coverKnown}
          onChange={(coverKnown) => reader.set({ coverKnown })}
          disabled={mounted && count === 0}
          hint={mounted && count === 0 ? t("read.coverKnownNone") : undefined}
        >
          {t("read.coverKnown")}
        </Check>
        <Check checked={reader.uncover} onChange={(uncover) => reader.set({ uncover })}>
          {t("read.uncoverAsRecited")}
        </Check>
        <Check checked={reader.fade} onChange={(fade) => reader.set({ fade })} hint={t("read.fadeHint")}>
          {t("read.fade")}
        </Check>
      </section>

      <section className="lg:hidden">
        <h3 className="mb-2 text-h3 font-bold">{t("mushaf.legend")}</h3>
        <KeyInWords />
      </section>
    </div>
  );
}
