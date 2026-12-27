"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useSettings } from "@/hooks/useSettings";
import { useTranslation } from "@/lib/i18n";
import { getResourceTafsirs, getResourceTranslations, getTafsir, getTranslation } from "@/lib/quran-api";
import { CURATED_TAFSIRS, CURATED_TRANSLATIONS, mergeResources } from "@/lib/reading-resources";
import type { TranslationResource } from "@/lib/types";

const SAHEEH = 20;
const IBN_KATHIR = 169;
const IBN_KATHIR_ARABIC = 14;
const MUYASSAR = 16;

/** A text from the API that belongs to one place, so an old one is never shown under a new verse. */
function useText(key: string | null, load: () => Promise<string | null>): { text: string | null; state: "loading" | "ready" | "failed" } {
  const [got, setGot] = useState<{ key: string; text: string | null; failed: boolean } | null>(null);
  useEffect(() => {
    if (key === null) return;
    let alive = true;
    load()
      .then((text) => alive && setGot({ key, text, failed: false }))
      .catch(() => alive && setGot({ key, text: null, failed: true }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the key says everything that load depends on
  }, [key]);
  if (got?.key !== key || !got) return { text: null, state: "loading" };
  return { text: got.text, state: got.failed ? "failed" : "ready" };
}

/**
 * What the verse means, and a longer tafsir for whoever asks. In English that's a translation, and in Arabic
 * at-Tafsir al-Muyassar, which says each verse again in easy words. All of it comes from Quran.com.
 */
export function VerseMeaning({ verseKey }: { verseKey: string }) {
  const { settings, updateSettings } = useSettings();
  const { t, isAr } = useTranslation();
  const [open, setOpen] = useState(false);
  const translations = useSources(getResourceTranslations, CURATED_TRANSLATIONS, "english");
  const tafsirs = useSources(getResourceTafsirs, CURATED_TAFSIRS, isAr ? "arabic" : "english");

  const source = settings.translationId ?? SAHEEH;
  // A tafsir chosen in the other language gives way to Ibn Kathir in this one.
  const chosen = settings.tafsirId ?? IBN_KATHIR;
  const longer = tafsirs.some(({ id }) => id === chosen) ? chosen : isAr ? IBN_KATHIR_ARABIC : IBN_KATHIR;

  const short = useText(settings.showTranslation ? `${verseKey} ${isAr ? "ar" : source}` : null, () =>
    isAr ? getTafsir(verseKey, MUYASSAR) : getTranslation(verseKey, source),
  );
  const tafsir = useText(open ? `${verseKey} ${longer}` : null, () => getTafsir(verseKey, longer));

  return (
    <section className="space-y-3">
      <h3 className="text-h3 font-bold">{t("read.meaning")}</h3>
      {settings.showTranslation && (
        <div>
          <Said {...short} missing={t("reading.unavailable")} />
          {isAr ? (
            <p className="mt-1 text-small text-soft">التفسير الميسر</p>
          ) : (
            <Source label={t("inlineControls.translation")} value={source} list={translations} onChange={(translationId) => updateSettings({ translationId })} />
          )}
        </div>
      )}
      <Button variant="ghost" aria-expanded={open} onClick={() => setOpen(!open)}>
        {t(open ? "reading.hideTafsir" : "reading.showTafsir")}
      </Button>
      {open && (
        <div>
          <Source label={t("settings.tafsirResource")} value={longer} list={tafsirs} onChange={(tafsirId) => updateSettings({ tafsirId })} />
          <div className="mt-2 max-h-96 overflow-y-auto border-y border-line py-3" tabIndex={0} role="region" aria-label={t("settings.tafsirResource")}>
            <Said {...tafsir} missing={t("reading.noTafsir")} />
          </div>
        </div>
      )}
    </section>
  );
}

function Said({ text, state, missing }: { text: string | null; state: "loading" | "ready" | "failed"; missing: string }) {
  if (state === "loading") return <p className="text-soft">…</p>;
  if (!text) return <p className="text-soft">{missing}</p>;
  // The translator's footnote numbers come as <sup>, and a tafsir has headings and paragraphs.
  return <div dir="auto" className="q-tafsir" dangerouslySetInnerHTML={{ __html: text }} />;
}

interface SourceProps {
  label: string;
  value: number;
  list: TranslationResource[];
  onChange: (id: number) => void;
}

/** Whose words they are, and the place to choose somebody else's. */
function Source({ label, value, list, onChange }: SourceProps) {
  const own = list.some(({ id }) => id === value) ? list : [{ id: value, name: `#${value}` }, ...list];
  return (
    <select className="pick mt-1 text-small font-normal text-soft" aria-label={label} value={value} onChange={(event) => onChange(Number(event.target.value))}>
      {own.map(({ id, name }) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </select>
  );
}

/** The API's list in one language, and until it's here the few that are known to be on it. */
function useSources(load: () => Promise<TranslationResource[]>, known: TranslationResource[], language: string): TranslationResource[] {
  const [all, setAll] = useState(known);
  useEffect(() => {
    let alive = true;
    load()
      .then((list) => alive && list.length > 0 && setAll(mergeResources(known, list)))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [load, known]);
  return all.filter(({ languageName }) => languageName === language);
}
