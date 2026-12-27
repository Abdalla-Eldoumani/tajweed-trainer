"use client";

import { useEffect } from "react";
import { SettingsProvider, useSettings } from "@/hooks/useSettings";
import { PWARegister } from "./PWARegister";
import { RouteAnalytics } from "./RouteAnalytics";
import { OfflineNotice } from "./OfflineNotice";
import { SaveNotice } from "./SaveNotice";
import { PlayerHost } from "@/components/ui/PlayerHost";
import { PlayerBar } from "@/components/ui/PlayerBar";
import { RevisionReminder } from "./RevisionReminder";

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

  // How the mushaf is set. mushaf.css reads these.
  useEffect(() => {
    if (!mounted) return;
    const root = document.documentElement;
    root.setAttribute("data-letters", settings.fontSize);
    root.toggleAttribute("data-notes", !!settings.mushafNotes);
    root.toggleAttribute("data-printed", !!settings.mushafPrinted);
  }, [settings.fontSize, settings.mushafNotes, settings.mushafPrinted, mounted]);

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
      <PlayerBar />
      <RevisionReminder />
    </SettingsProvider>
  );
}
