import Link from "next/link";
import { useTranslation } from "@/lib/i18n";
import { toArabicIndic } from "@/lib/utils";

interface PracticeModuleCardProps {
  href: string;
  title: string;
  description?: string;
  questionCount: number;
  lastScore: number | null;
}

export function PracticeModuleCard({ href, title, description, questionCount, lastScore }: PracticeModuleCardProps) {
  const { t, isAr } = useTranslation();
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));

  return (
    <Link href={href} className="flex flex-wrap items-baseline gap-x-6 py-4 transition-colors hover:bg-bg-subtle">
      <div className="min-w-0 flex-1 basis-60">
        <h2 className="text-h3 font-bold">{title}</h2>
        {description && <p className="text-small text-text-muted">{description}</p>}
      </div>
      <p className="flex gap-6 text-small text-text-muted tabular-nums">
        {lastScore !== null && (
          <span>
            {t("practice.hub.lastScore")}: {num(lastScore)}%
          </span>
        )}
        <span>
          {num(questionCount)} {t("practice.hub.questions")}
        </span>
      </p>
    </Link>
  );
}
