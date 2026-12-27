"use client";

import Link from "next/link";
import { Sentence } from "@/components/ui/Sentence";
import { useTranslation } from "@/lib/i18n";

export default function NotFound() {
  const { t } = useTranslation();
  const link = (href: string, name: string) => (
    <Link href={href} className="link">
      {t(name)}
    </Link>
  );

  return (
    <div className="pb-10 pt-8 sm:pt-10">
      <h1 className="text-h1 font-bold">{t("notFound.title")}</h1>
      <p className="mt-3 max-w-read">
        <Sentence text={t("notFound.description")} parts={{ search: link("/search", "notFound.search"), home: link("/", "notFound.home") }} />
      </p>
    </div>
  );
}
