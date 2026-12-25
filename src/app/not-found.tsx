"use client";

import Link from "next/link";
import { useTranslation } from "@/lib/i18n";

export default function NotFound() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <h1 className="text-h1 font-bold mb-2">{t("notFound.title")}</h1>
      <p className="text-text-muted mb-6 max-w-sm">
        {t("notFound.description")}
      </p>
      <div className="flex gap-3">
        <Link
          href="/"
          className="px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-medium hover:bg-primary-weak dark:bg-gold dark:text-ink dark:hover:bg-gold-deep transition-colors"
        >
          {t("notFound.goHome")}
        </Link>
        <Link
          href="/learn"
          className="px-4 py-2 rounded-lg border border-border text-sm font-medium hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark transition-colors"
        >
          {t("notFound.startLearning")}
        </Link>
      </div>
    </div>
  );
}
