"use client";

import { useSyncExternalStore } from "react";
import { useTranslation } from "@/lib/i18n";

function onChange(changed: () => void) {
  window.addEventListener("online", changed);
  window.addEventListener("offline", changed);
  return () => {
    window.removeEventListener("online", changed);
    window.removeEventListener("offline", changed);
  };
}

/** A line under the head that says there's no connection, and what works without one. */
export function OfflineNotice() {
  const { t } = useTranslation();
  const offline = useSyncExternalStore(onChange, () => !navigator.onLine, () => false);
  // The empty line stays, because a screen reader only says what changes in a line it knows.
  return (
    <div role="status" className={offline ? "border-b border-line bg-wash" : "sr-only"}>
      {offline && <p className="mx-auto max-w-page px-4 py-1.5 text-small sm:px-8">{t("offline.notice")}</p>}
    </div>
  );
}
