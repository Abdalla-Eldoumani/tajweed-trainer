"use client";

import { useTranslation } from "@/lib/i18n";

export function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="max-w-4xl mx-auto px-4 pt-6 pb-28 md:pb-8 flex flex-wrap gap-x-6 border-t border-border text-small text-text-muted">
      <p className="py-2.5">
        <span suppressHydrationWarning>{t("footer.madeBy")}</span>{" "}
        <a href="https://abdallaeldoumani.com" className="text-text underline underline-offset-4 decoration-border hover:decoration-current">
          Abdalla Eldoumani
        </a>
      </p>
      <a
        href="https://github.com/Abdalla-Eldoumani/tajweed-trainer"
        className="py-2.5 text-text underline underline-offset-4 decoration-border hover:decoration-current"
        suppressHydrationWarning
      >
        {t("footer.source")}
      </a>
    </footer>
  );
}
