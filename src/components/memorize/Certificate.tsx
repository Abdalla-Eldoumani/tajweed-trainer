"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { useNear } from "@/hooks/useNear";
import { CERTIFICATE, drawCertificate, pagesOf } from "@/lib/certificate";
import { useCount } from "@/lib/count";
import { useTranslation } from "@/lib/i18n";
import { versesForJuz } from "@/lib/memorization-scope";
import { loadMap } from "@/lib/mushaf-map";
import { recordCertificate } from "@/lib/storage";
import { toArabicIndic } from "@/lib/utils";

interface CertificateProps {
  /** The juz that somebody knows, or null for reading to the end of the mushaf. */
  juz: number | null;
  children: ReactNode;
}

/** The pages somebody has finished, as a picture to keep. */
export function Certificate({ juz, children }: CertificateProps) {
  const { t, isAr } = useTranslation();
  const count = useCount();
  const [name, setName] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const near = useNear(canvas);

  const date = new Date().toLocaleDateString(isAr ? "ar-EG" : "en-GB", { day: "numeric", month: "long", year: "numeric" });
  const title = juz === null ? t("certificate.whole") : t("heart.juz").replace("{n}", isAr ? toArabicIndic(juz) : String(juz));
  const line = juz === null ? t("certificate.read") : t("certificate.known").replace("{verses}", count("verse", versesForJuz(juz).length));

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!near || !context) return;
    let alive = true;
    const family = getComputedStyle(document.body).fontFamily;
    // It fails when a stand-in for the font isn't on this computer, and that one isn't needed.
    const font = document.fonts.load(`600 40px ${family}`, title).catch(() => {});
    Promise.all([loadMap(), font]).then(
      ([map]) => alive && drawCertificate(context, { title, line, name: name.trim(), foot: `${t("app.title")}${isAr ? "، " : ", "}${date}`, pages: pagesOf(juz), dir: isAr ? "rtl" : "ltr" }, map, family),
      () => {},
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- t only changes with the language
  }, [near, juz, title, line, name, date, isAr]);

  const save = () =>
    canvas.current?.toBlob((picture) => {
      if (!picture) return;
      const url = URL.createObjectURL(picture);
      const link = Object.assign(document.createElement("a"), { href: url, download: juz === null ? "tajweed-whole-quran.png" : `tajweed-juz-${juz}.png` });
      link.click();
      URL.revokeObjectURL(url);
      recordCertificate({ kind: juz === null ? "khatmah" : "juz", ref: juz, dateIso: new Date().toLocaleDateString("en-CA") });
    }, "image/png");

  return (
    <section className="mt-14">
      <h2 className="text-h2 font-bold">{t("certificate.title")}</h2>
      <div className="mt-3 items-start gap-x-14 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,34rem)]">
        <div>
          <p className="max-w-read">{children}</p>
          <label className="mt-5 block max-w-sm">
            {t("certificate.name")}
            <input className="field mt-1" value={name} maxLength={60} autoComplete="off" onChange={(event) => setName(event.target.value)} />
          </label>
          <Button variant="outline" className="mt-4" onClick={save}>
            {t("certificate.save")}
          </Button>
        </div>
        <canvas ref={canvas} width={CERTIFICATE.width} height={CERTIFICATE.height} role="img" aria-label={`${title}, ${line}`} className="mt-6 block h-auto w-full border border-line md:mt-0" />
      </div>
    </section>
  );
}
