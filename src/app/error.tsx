"use client";

import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { useTranslation } from "@/lib/i18n";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  const { t } = useTranslation();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="pb-10 pt-8 sm:pt-10">
      <h1 className="text-h1 font-bold">{t("error.title")}</h1>
      <p className="mt-3 max-w-read">{t("error.body")}</p>
      <div className="mt-6 flex flex-wrap items-center gap-6">
        <Button onClick={() => retry()}>{t("error.retry")}</Button>
        <ButtonLink href="/" variant="ghost">
          {t("error.goHome")}
        </ButtonLink>
      </div>
    </div>
  );
}
