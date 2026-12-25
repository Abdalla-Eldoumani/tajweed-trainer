import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";

interface SectionBannerProps {
  title: string;
  /** The same title in the other language. */
  subtitle?: string;
  className?: string;
}

export function SectionBanner({ title, subtitle, className }: SectionBannerProps) {
  const { isAr } = useTranslation();
  return (
    <header className={cn("flex flex-wrap items-baseline justify-between gap-x-6 border-b border-border pb-3", className)}>
      <h1 className="font-bold text-h2 sm:text-h1">{title}</h1>
      {subtitle && (
        <p
          className={isAr ? "text-small text-text-muted" : "font-arabic text-arabic-md !leading-normal text-text-muted"}
          dir={isAr ? "ltr" : "rtl"}
          lang={isAr ? "en" : "ar"}
        >
          {subtitle}
        </p>
      )}
    </header>
  );
}
