"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { useProgress } from "@/hooks/useProgress";
import { useTranslation } from "@/lib/i18n";
import { getModuleMastery } from "@/lib/mastery";
import { MODULES } from "@/components/layout/nav-data";
import { toArabicIndic } from "@/lib/utils";

export function MasterySection() {
  const { t, isAr } = useTranslation();
  const { progress } = useProgress();

  const [mounted, setMounted] = useState(false);
  const [map, setMap] = useState<Record<string, string> | null>(null);
  useEffect(() => {
    setMounted(true);
    // Loaded after the page, because it brings every question with it.
    import("@/lib/question-pool").then((m) => setMap(m.getQuestionModuleMap()));
  }, []);

  const moduleIds = useMemo(() => MODULES.map((m) => m.id), []);
  const rows = useMemo(() => {
    if (!mounted || !map) return [];
    // The day here. toISOString() gives the day in Greenwich.
    const today = new Date().toLocaleDateString("en-CA");
    return getModuleMastery(progress, map, moduleIds, today);
  }, [mounted, map, progress, moduleIds]);

  if (!mounted) return null;

  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const moduleName = (id: string) => {
    const mod = MODULES.find((m) => m.id === id);
    return mod ? (isAr ? mod.labelAr : mod.label) : id;
  };
  const anyActivity = rows.some((r) => r.level !== "untouched");

  return (
    <div>
      <h2 className="text-h3 font-bold mb-3">{t("mastery.title")}</h2>
      {!anyActivity ? (
        <Card>
          <p className="text-sm text-text-muted">{t("mastery.empty")}</p>
        </Card>
      ) : (
        <Card>
          <div className="space-y-2">
            {rows.map((r) => (
              <div
                key={r.moduleId}
                className="flex items-center justify-between gap-3 py-1.5 border-b border-border last:border-0"
              >
                <span className="text-sm font-medium truncate min-w-0 flex-1">{moduleName(r.moduleId)}</span>
                <div className="flex items-center gap-2 shrink-0 text-xs text-text-muted">
                  {r.bestScore !== null && (
                    <span>{t("mastery.best")} {num(r.bestScore)}%</span>
                  )}
                  {r.mastered > 0 && <span>{num(r.mastered)} {t("mastery.mastered")}</span>}
                  {r.due > 0 && <span className="text-accent">{num(r.due)} {t("mastery.due")}</span>}
                  <span className="w-20 text-end font-medium text-text">{t(`mastery.level.${r.level}`)}</span>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-text-muted mt-3">{t("mastery.help")}</p>
        </Card>
      )}
    </div>
  );
}
