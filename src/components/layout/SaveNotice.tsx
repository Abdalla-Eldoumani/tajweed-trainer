"use client";

import { useSyncExternalStore } from "react";
import { useTranslation } from "@/lib/i18n";
import { hasSaveFailed, subscribeProgressChanged } from "@/lib/progress-events";

export function SaveNotice() {
  const { t } = useTranslation();
  const failed = useSyncExternalStore(subscribeProgressChanged, hasSaveFailed, () => false);
  if (!failed) return null;
  return (
    <p
      role="status"
      className="pointer-events-none fixed inset-x-3 top-3 z-[70] mx-auto w-fit rounded-lg border border-err bg-bg-card px-4 py-2 text-small text-text"
    >
      {t("storage.failed")}
    </p>
  );
}
