"use client";

import { useSyncExternalStore } from "react";
import { useTranslation } from "@/lib/i18n";
import { hasSaveFailed, subscribeProgressChanged } from "@/lib/progress-events";

/** Stays at the bottom for as long as nothing can be saved. */
export function SaveNotice() {
  const { t } = useTranslation();
  const failed = useSyncExternalStore(subscribeProgressChanged, hasSaveFailed, () => false);
  if (!failed) return null;
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 z-[70] bg-ink text-paper" style={{ bottom: "calc(var(--bar) + var(--player))" }}>
      <p className="mx-auto max-w-page px-4 py-2 text-small sm:px-8">{t("storage.failed")}</p>
    </div>
  );
}
