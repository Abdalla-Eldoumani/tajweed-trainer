"use client";

import { useEffect } from "react";
import { dueToday } from "@/hooks/useMemorizationReviews";
import { useSettings } from "@/hooks/useSettings";
import { useCount } from "@/lib/count";
import { useTranslation } from "@/lib/i18n";
import { isInstalled, isNotificationSupported, shouldNotify } from "@/lib/notification-gate";

const SHOWN = "murajaah-notified";

/**
 * A reminder of the verses to go over, once each time the installed app is opened, for somebody who asked for it.
 * Nothing is sent from anywhere, so nothing comes while the app is closed.
 */
export function RevisionReminder() {
  const { settings, mounted } = useSettings();
  const { t } = useTranslation();
  const count = useCount();

  // Only when the app opens. Somebody who has just switched it on doesn't need reminding.
  useEffect(() => {
    if (!mounted) return;
    const due = dueToday().length;
    const show = shouldNotify({
      installed: isInstalled(),
      supported: isNotificationSupported(),
      permissionGranted: isNotificationSupported() && Notification.permission === "granted",
      enabled: !!settings.revisionRemindersEnabled,
      dueCount: due,
    });
    if (!show || sessionStorage.getItem(SHOWN)) return;
    sessionStorage.setItem(SHOWN, "1");
    const title = t("reminder.title");
    const options = { body: t("reminder.body").replace("{verses}", count("verse", due)), tag: "murajaah-due", icon: "/icon.svg", badge: "/icon.svg" };
    // Chrome on Android only takes one from the service worker.
    navigator.serviceWorker?.ready.then((worker) => worker.showNotification(title, options)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as soon as the settings are read
  }, [mounted]);

  return null;
}
