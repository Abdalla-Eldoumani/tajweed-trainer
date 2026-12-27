"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Check } from "@/components/ui/Check";
import { ReciterPick } from "@/components/ui/ReciterPick";
import { Pick, Sentence } from "@/components/ui/Sentence";
import { useSettings } from "@/hooks/useSettings";
import { useSources } from "@/hooks/useSources";
import { useCount } from "@/lib/count";
import { useTranslation } from "@/lib/i18n";
import { isInstalled, isNotificationSupported } from "@/lib/notification-gate";
import { normalizeReciterId } from "@/lib/reciters";
import { exportProgress, getProgress, importProgress, shouldRemindBackup } from "@/lib/storage";
import type { TranslationResource, UserSettings } from "@/lib/types";
import { Papers } from "./Papers";

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "ar", label: "العربية" },
] as const;
const SIZES = ["normal", "large", "xlarge"] as const;
const SPEEDS = [1, 0.75, 0.5] as const;
const CAPS = [3, 5, 7, 10] as const;
const SPACINGS = [0.5, 0.75, 1, 1.5, 2] as const;
const HINTS = [1, 2, 3, 5, 10] as const;
const MOST_REPEATS = 20;

/** A number that isn't one of the choices, from an older version or a copy, stays in the list. */
const withOwn = (list: readonly number[], own: number) => (list.includes(own) ? [...list] : [...list, own].sort((a, b) => a - b));

export function Settings() {
  const { settings, updateSettings } = useSettings();
  const { t, isAr } = useTranslation();
  const count = useCount();
  const { translations, translation, tafsirs, tafsir } = useSources();
  const set = <K extends keyof UserSettings>(key: K) => (value: UserSettings[K]) => updateSettings({ [key]: value });

  const cap = settings.newVerseCap ?? 5;
  const spacing = settings.reviewIntervalModifier ?? 1;
  const hints = settings.peekBudget ?? 3;
  const repeats = settings.tikrarTarget ?? 5;

  return (
    <div className="pb-10 pt-8 sm:pt-10">
      <h1 className="text-h1 font-bold">{t("settings.title")}</h1>

      <Part title={t("settings.look")}>
        <Papers />
        <p>
          <Sentence text={t("settings.siteLanguage")} parts={{ language: <Pick label={t("settings.language")} value={settings.language} options={LANGUAGES} onChange={set("language")} /> }} />
        </p>
        <p>
          <Sentence
            text={t("settings.letters")}
            parts={{
              size: <Pick label={t("settings.lettersLabel")} value={settings.fontSize} options={SIZES.map((value) => ({ value, label: t(`settings.letters.${value}`) }))} onChange={set("fontSize")} />,
            }}
          />
        </p>
      </Part>

      <Part title={t("settings.sound")}>
        <p>
          <Sentence
            text={t("settings.hear")}
            parts={{
              reciter: <ReciterPick label={t("settings.reciter")} value={normalizeReciterId(settings.reciter)} onChange={set("reciter")} />,
              speed: (
                <Pick
                  label={t("settings.speed")}
                  value={settings.playbackSpeed}
                  options={SPEEDS.map((value) => ({ value, label: t(`settings.speed.${value}`) }))}
                  onChange={set("playbackSpeed")}
                />
              ),
            }}
          />
        </p>
        <p>
          <Sentence
            text={t("settings.hearRevising")}
            parts={{
              reciter: (
                <ReciterPick
                  label={t("settings.revisionReciter")}
                  first={t("settings.sameReciter")}
                  value={settings.revisionReciter ? normalizeReciterId(settings.revisionReciter) : ""}
                  onChange={(id) => updateSettings({ revisionReciter: id || undefined })}
                />
              ),
            }}
          />
        </p>
      </Part>

      <Part title={t("settings.meaning")}>
        <p>
          <Sentence
            text={t("settings.translateWith")}
            parts={{
              translation: <SourcePick label={t("settings.translation")} value={translation} list={translations} onChange={set("translationId")} />,
              tafsir: <SourcePick label={t("settings.tafsirResource")} value={tafsir} list={tafsirs} onChange={set("tafsirId")} />,
            }}
          />
        </p>
        <div>
          <Check checked={settings.showTranslation} onChange={set("showTranslation")}>
            {t("settings.showTranslation")}
          </Check>
          {!isAr && (
            <Check checked={settings.showTransliteration} onChange={set("showTransliteration")}>
              {t("settings.showTransliteration")}
            </Check>
          )}
          <Check checked={!!settings.showWordByWord} onChange={set("showWordByWord")}>
            {t("settings.showWordByWord")}
          </Check>
        </div>
      </Part>

      <Part id="revision" title={t("settings.heart")}>
        <p>
          <Sentence
            text={t("settings.cap")}
            parts={{ n: <Pick label={t("settings.capLabel")} value={cap} options={withOwn(CAPS, cap).map((value) => ({ value, label: isAr ? count("verse", value, true) : String(value) }))} onChange={set("newVerseCap")} /> }}
          />{" "}
          <Sentence
            text={t("settings.spacing")}
            parts={{
              when: (
                <Pick
                  label={t("settings.spacingLabel")}
                  value={spacing}
                  options={withOwn(SPACINGS, spacing).map((value) => ({ value, label: (SPACINGS as readonly number[]).includes(value) ? t(`settings.spacing.${value}`) : `${value}×` }))}
                  onChange={set("reviewIntervalModifier")}
                />
              ),
            }}
          />
        </p>
        <p>
          <Sentence
            text={t("settings.hints")}
            parts={{ n: <Pick label={t("settings.hintsLabel")} value={hints} options={withOwn(HINTS, hints).map((value) => ({ value, label: count("verse", value, true) }))} onChange={set("peekBudget")} /> }}
          />{" "}
          <Sentence
            text={t("settings.repeats")}
            parts={{
              times: (
                <Pick
                  label={t("settings.repeatsLabel")}
                  value={repeats}
                  options={Array.from({ length: MOST_REPEATS }, (_, i) => ({ value: i + 1, label: count("time", i + 1, true) }))}
                  onChange={set("tikrarTarget")}
                />
              ),
            }}
          />
        </p>
        <div>
          <Check checked={!settings.diacriticInsensitive} onChange={(strict) => updateSettings({ diacriticInsensitive: !strict })}>
            {t("settings.strictWriting")}
          </Check>
          <Reminder />
        </div>
      </Part>

      <Part id="backup" title={t("settings.data")}>
        <Backup />
      </Part>

      <Part id="sources" title={t("settings.sources")}>
        <p>
          {t("settings.sources.print")} {t("settings.sources.text")}
        </p>
        <p>{t("settings.sources.rules")}</p>
        <p>
          {t("settings.sources.rest")}{" "}
          <a className="link" href="https://github.com/Abdalla-Eldoumani/tajweed-trainer/blob/main/docs/sources.md">
            {t("settings.sources.all")}
          </a>
        </p>
      </Part>
    </div>
  );
}

function Part({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="mt-10 gap-x-10 border-t border-line pt-6 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <h2 className="text-h3 font-bold">{title}</h2>
      <div className="max-w-[46rem] space-y-4 max-lg:mt-4 [&_p:has(select)]:leading-loose">{children}</div>
    </section>
  );
}

function SourcePick({ label, value, list, onChange }: { label: string; value: number; list: TranslationResource[]; onChange: (id: number) => void }) {
  const own = list.some(({ id }) => id === value) ? list : [{ id: value, name: `#${value}` }, ...list];
  return <Pick label={label} value={value} options={own.map(({ id, name }) => ({ value: id, label: name }))} onChange={onChange} />;
}

/** Only an installed app can show one that somebody would see. */
function Reminder() {
  const { settings, updateSettings } = useSettings();
  const { t } = useTranslation();
  const [possible, setPossible] = useState(false);
  const [denied, setDenied] = useState(false);
  useEffect(() => setPossible(isNotificationSupported() && isInstalled()), []);
  if (!possible) return null;

  // A browser only asks for permission after a click, so it's asked for here.
  const change = async (on: boolean) => {
    const granted = !on || (await Notification.requestPermission()) === "granted";
    updateSettings({ revisionRemindersEnabled: on && granted });
    setDenied(!granted);
  };
  return (
    <>
      <Check checked={settings.revisionRemindersEnabled ?? false} onChange={change} hint={t("settings.reminderHint")}>
        {t("settings.reminder")}
      </Check>
      {denied && <p role="alert">{t("settings.reminderDenied")}</p>}
    </>
  );
}

function Backup() {
  const { t } = useTranslation();
  const [said, setSaid] = useState<string | null>(null);
  const [old, setOld] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => setOld(shouldRemindBackup(getProgress(), new Date())), []);

  const save = () => {
    const url = URL.createObjectURL(new Blob([exportProgress()], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: `tajweed-trainer-${new Date().toLocaleDateString("en-CA")}.json` }).click();
    URL.revokeObjectURL(url);
    setSaid("settings.copySaved");
    setOld(false);
  };
  const bringBack = async (own?: File) => {
    if (!own) return;
    const worked = importProgress(await own.text());
    setSaid(worked ? "settings.copyBack" : "settings.notACopy");
    // Everything on the page has read the old one already.
    if (worked) setTimeout(() => window.location.reload(), 900);
  };

  return (
    <>
      <p>
        {t("settings.dataText")} {old && <b>{t("settings.noCopyYet")}</b>}
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <Button onClick={save}>{t("settings.saveCopy")}</Button>
        <Button variant="outline" onClick={() => file.current?.click()}>
          {t("settings.bringBack")}
        </Button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-label={t("settings.bringBack")}
          onChange={(event) => {
            void bringBack(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <p role="status">{said && t(said)}</p>
      </div>
    </>
  );
}
