"use client";

import { useTranslation } from "@/lib/i18n";

export function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="mt-24 border-t border-line print:hidden" style={{ paddingBottom: "calc(var(--bar) + var(--player))" }}>
      <div className="mx-auto flex max-w-page flex-wrap items-baseline gap-x-8 gap-y-1 px-4 py-6 text-small text-soft sm:px-8">
        <p>
          <span suppressHydrationWarning>{t("footer.madeBy")}</span>{" "}
          <a href="https://abdallaeldoumani.com" className="link text-ink">
            Abdalla Eldoumani
          </a>
        </p>
        <a href="https://github.com/Abdalla-Eldoumani/tajweed-trainer" className="link text-ink" suppressHydrationWarning>
          {t("footer.source")}
        </a>
        <p suppressHydrationWarning>{t("footer.font")}</p>
      </div>
    </footer>
  );
}
