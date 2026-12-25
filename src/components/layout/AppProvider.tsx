"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { SettingsProvider, useSettings } from "@/hooks/useSettings";
import { PWARegister } from "./PWARegister";
import { RouteAnalytics } from "./RouteAnalytics";
import { OfflineNotice } from "./OfflineNotice";
import { SaveNotice } from "./SaveNotice";
import { PlayerHost } from "@/components/ui/PlayerHost";
import { MiniPlayer } from "@/components/ui/MiniPlayer";
import { RevisionReminder } from "./RevisionReminder";

// The reader has its own transport.
function GlobalMiniPlayer() {
  const pathname = usePathname();
  if (pathname?.startsWith("/mushaf")) return null;
  return <MiniPlayer />;
}

function SettingsSync({ children }: { children: React.ReactNode }) {
  const { settings, mounted } = useSettings();

  // The script in layout.tsx has already set these from storage. Until this mounts
  // the settings are only defaults, and applying them would flash the wrong theme.
  useEffect(() => {
    if (!mounted) return;
    document.documentElement.setAttribute("data-theme", settings.theme);
  }, [settings.theme, mounted]);

  useEffect(() => {
    if (!mounted) return;
    const lang = settings.language ?? "en";
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [settings.language, mounted]);

  return <>{children}</>;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  return (
    <SettingsProvider>
      <PWARegister />
      <RouteAnalytics />
      <OfflineNotice />
      <SaveNotice />
      <SettingsSync>{children}</SettingsSync>
      <PlayerHost />
      <GlobalMiniPlayer />
      <RevisionReminder />
    </SettingsProvider>
  );
}
