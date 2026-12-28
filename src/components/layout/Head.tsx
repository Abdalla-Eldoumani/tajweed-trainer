"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSettings } from "@/hooks/useSettings";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./nav-data";

/**
 * The line at the top of every page, like the running head of a mushaf page. The five places move to the bottom on a
 * phone, and there the words stop growing where they would run into each other.
 */
export function Head() {
  const pathname = usePathname();
  const { settings, updateSettings } = useSettings();
  const { t, isAr } = useTranslation();
  const at = (href?: string) => !!href && (pathname === href || pathname.startsWith(`${href}/`));

  const places = NAV_ITEMS.map(({ href, label, labelAr, also }) => ({ href, name: isAr ? labelAr : label, here: at(href) || at(also) }));

  return (
    <>
      <a
        href="#content"
        className="skip-link fixed start-3 top-3 z-50 bg-ink px-4 py-2 text-paper"
        suppressHydrationWarning
      >
        {t("nav.skip")}
      </a>

      <header className="border-b border-ink print:hidden max-md:text-[min(1.3125rem,5.6vw)]" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
        <div className="mx-auto flex h-14 max-w-page items-stretch px-4 sm:px-8 md:h-16">
          <Link href="/" className="me-6 flex items-center whitespace-nowrap font-bold lg:me-12">
            {/* The server renders English, and the stored language can be Arabic. */}
            <span suppressHydrationWarning>{t("app.title")}</span>
          </Link>
          <nav aria-label={t("nav.main")} className="hidden items-stretch gap-6 md:flex lg:gap-9">
            {places.map(({ href, name, here }) => (
              <Link
                key={href}
                href={href}
                aria-current={here ? "page" : undefined}
                className={cn("-mb-px flex items-center border-b-[3px] pt-[3px]", here ? "border-ink" : "border-transparent hover:border-line")}
                suppressHydrationWarning
              >
                {name}
              </Link>
            ))}
          </nav>
          <div className="ms-auto flex items-stretch gap-5 lg:gap-7">
            <button
              type="button"
              onClick={() => updateSettings({ language: isAr ? "en" : "ar" })}
              className="flex min-w-tap items-center justify-center hover:underline"
              lang={isAr ? "en" : "ar"}
              aria-label={isAr ? "Switch to English" : "التبديل إلى العربية"}
              suppressHydrationWarning
            >
              {isAr ? "English" : "عربي"}
            </button>
            <Link
              href="/settings"
              aria-current={at("/settings") ? "page" : undefined}
              className={cn("-mb-px flex items-center border-b-[3px] pt-[3px]", at("/settings") ? "border-ink" : "border-transparent hover:border-line")}
              suppressHydrationWarning
            >
              {t("nav.settings")}
            </Link>
          </div>
        </div>
      </header>

      <nav
        aria-label={t("nav.main")}
        className="fixed inset-x-0 bottom-0 z-40 flex justify-between border-t border-ink bg-paper px-[6px] text-[min(1.3125rem,5.6vw)] md:hidden print:hidden"
        style={{ height: "var(--bar)", paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        {places.map(({ href, name, here }) => (
          <Link
            key={href}
            href={href}
            aria-current={here ? "page" : undefined}
            className={cn("-mt-px flex min-w-[44px] flex-auto items-center justify-center border-t-[3px] px-[4px] pb-[3px]", here ? "border-ink" : "border-transparent")}
            suppressHydrationWarning
          >
            {name}
          </Link>
        ))}
      </nav>
    </>
  );
}
