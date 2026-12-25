"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { MODULES, NAV_ITEMS, ChevronIcon } from "./nav-data";
import { LanguageToggle } from "@/components/ui/LanguageToggle";
import { RuleDots } from "@/components/learn/RuleDots";
import { useTranslation } from "@/lib/i18n";

const StarIcon = ({ className }: { className?: string }) => (
  <svg className={className} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    <rect x="6.2" y="6.2" width="11.6" height="11.6" />
    <rect x="6.2" y="6.2" width="11.6" height="11.6" transform="rotate(45 12 12)" />
  </svg>
);

export function Sidebar() {
  const pathname = usePathname();
  const [learnExpanded, setLearnExpanded] = useState(pathname.startsWith("/learn"));
  const { t, isAr } = useTranslation();

  return (
    <>
      <a
        href="#content"
        className="skip-link fixed top-3 start-3 z-[80] rounded-lg bg-primary px-4 py-2.5 text-on-primary dark:bg-gold dark:text-ink"
        suppressHydrationWarning
      >
        {t("nav.skip")}
      </a>

      <aside className="hidden md:flex flex-col w-[260px] h-screen fixed top-0 bg-bg text-text border-e border-border overflow-y-auto start-0">
        <div className="p-5 border-b border-border">
          <Link href="/" className="block">
            <div className="flex items-center gap-2 text-lg font-heading font-bold">
              <StarIcon className="shrink-0 text-gold" />
              {/* The server renders English, and the stored language can be Arabic. */}
              <span suppressHydrationWarning>{t("app.title")}</span>
            </div>
            <p className="w-fit ps-6 text-sm font-arabic text-text-muted" dir="rtl" lang="ar">
              {t("app.titleAr")}
            </p>
          </Link>
          <div className="mt-3">
            <LanguageToggle />
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1" aria-label={t("nav.sidebar")}>
          {NAV_ITEMS.map((item) => {
            const isActive = item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

            const label = isAr ? item.labelAr : item.label;

            return (
              <div key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  onClick={(e) => {
                    if (item.expandable) {
                      e.preventDefault();
                      setLearnExpanded(!learnExpanded);
                    }
                  }}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 min-h-[44px] rounded-lg text-sm font-medium transition-colors",
                    isActive
                      ? "bg-bg-subtle text-text"
                      : "text-text-muted hover:bg-bg-subtle hover:text-text"
                  )}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="flex-1">{label}</span>
                  {item.expandable && (
                    <ChevronIcon className={cn("w-4 h-4 transition-transform", learnExpanded && "rotate-90", isAr && !learnExpanded && "rotate-180")} />
                  )}
                </Link>

                {item.expandable && learnExpanded && (
                  <div className="ms-8 mt-1 space-y-0.5">
                    <Link
                      href="/learn"
                      className={cn(
                        "flex items-center px-3 py-1.5 min-h-[44px] rounded text-xs font-medium transition-colors",
                        pathname === "/learn"
                          ? "text-text"
                          : "text-text-muted hover:text-text"
                      )}
                    >
                      {t("nav.allModules")}
                    </Link>
                    {MODULES.map((m) => {
                      const moduleActive = pathname === `/learn/${m.id}`;
                      return (
                        <Link
                          key={m.id}
                          href={`/learn/${m.id}`}
                          className={cn(
                            "flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] rounded text-xs transition-colors",
                            moduleActive
                              ? "text-text font-medium"
                              : "text-text-muted hover:text-text"
                          )}
                        >
                          <span className="flex-1">{isAr ? m.labelAr : m.label}</span>
                          <RuleDots lesson={m.id} />
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </aside>

      <nav
        className="md:hidden fixed bottom-0 inset-x-0 bg-bg border-t border-border z-50"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
        aria-label={t("nav.bottomTabs")}
      >
        <div className="flex items-stretch h-16 overflow-x-auto">
          {NAV_ITEMS.filter((i) => !i.expandable || i.href === "/learn").map((item) => {
            const href = item.expandable ? "/learn" : item.href;
            const isActive = href === "/"
              ? pathname === "/"
              : pathname.startsWith(href);
            const label = isAr ? item.labelAr : item.label;

            // Not text-micro: tailwind-merge reads that as a colour and drops it.
            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex min-w-fit flex-1 flex-col items-center justify-center gap-1 min-h-[44px] px-0.5 py-1 text-[0.8125rem] font-medium transition-colors",
                  isActive
                    ? "text-text"
                    : "text-text-muted"
                )}
              >
                <item.icon className="w-5 h-5" />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
