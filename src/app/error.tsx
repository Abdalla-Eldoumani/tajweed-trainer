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
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <h1 className="text-h1 font-bold mb-2">{t("error.title")}</h1>
      <p className="text-text-muted mb-6 max-w-sm">{t("error.body")}</p>
      <div className="flex gap-3">
        <Button onClick={() => retry()}>{t("error.retry")}</Button>
        <ButtonLink href="/" variant="outline">{t("error.goHome")}</ButtonLink>
      </div>
    </div>
  );
}
