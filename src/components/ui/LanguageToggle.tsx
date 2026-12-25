"use client";

import { useSettings } from "@/hooks/useSettings";
import { cn } from "@/lib/utils";

interface LanguageToggleProps {
  className?: string;
}

export function LanguageToggle({ className }: LanguageToggleProps) {
  const { settings, updateSettings } = useSettings();
  const isAr = settings.language === "ar";

  return (
    <button
      onClick={() => updateSettings({ language: isAr ? "en" : "ar" })}
      className={cn(
        "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-medium border transition-colors min-h-[44px]",
        "border-border hover:border-gold",
        className
      )}
      aria-label={isAr ? "Switch to English" : "التبديل إلى العربية"}
    >
      <span className={cn("transition-colors", isAr ? "text-text-muted" : "font-bold")}>EN</span>
      <span aria-hidden="true" className="h-4 w-px bg-border" />
      <span className={cn("font-arabic transition-colors", isAr ? "font-bold" : "text-text-muted")}>عربي</span>
    </button>
  );
}
