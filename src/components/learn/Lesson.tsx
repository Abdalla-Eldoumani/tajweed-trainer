"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { LESSONS } from "@/components/home/LessonList";
import { Button, ButtonLink } from "@/components/ui/Button";
import { useProgress } from "@/hooks/useProgress";
import { useReadSections } from "@/hooks/useReadSections";
import { useTranslation } from "@/lib/i18n";
import { cn, curly, toArabicIndic } from "@/lib/utils";
import { Paragraph } from "./parts";
import { Sources } from "./Sources";

export interface LessonPart {
  id: string;
  title: string;
}

interface LessonProps {
  /** The module's id in learning-path.json. */
  id: string;
  title: string;
  /** The same title in the other language. */
  other: string;
  intro: string;
  parts: LessonPart[];
  /** The lesson's id in content-review.json, and names for entries that aren't parts. */
  sources: string;
  names?: Record<string, string>;
  children: ReactNode;
}

const short = (title: string) => curly(title.replace(/\s*\([^)]*\)\s*$/, ""));

/** A lesson, read from top to bottom like a page of a book, with its own contents in the margin. */
export function Lesson({ id, title, other, intro, parts, sources, names, children }: LessonProps) {
  const { t, isAr } = useTranslation();
  const { markLessonComplete, moduleProgress } = useProgress();
  const ids = parts.map((part) => part.id).join(" ");
  const { readSet, current } = useReadSections(id, ids);
  const main = `${id}-main`;
  const done = moduleProgress(id).lessonsCompleted.includes(main);

  const at = LESSONS.findIndex((lesson) => lesson.id === id);
  const name = (i: number) => curly(isAr ? LESSONS[i].title_ar : LESSONS[i].title_en);
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const read = parts.filter((part) => readSet.has(part.id)).length;

  return (
    <div className="pt-8 sm:pt-12 lg:grid lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-x-16 print:block print:pt-0">
      <nav aria-label={t("lesson.contents")} className="hidden lg:block print:hidden">
        <div className="sticky top-8 max-h-[calc(100vh-4rem)] overflow-y-auto pb-4">
          <p className="font-bold">{t("lesson.contents")}</p>
          <ol className="mt-2 border-s border-line">
            {parts.map((part) => (
              <li key={part.id}>
                <a
                  href={`#${part.id}`}
                  aria-current={current === part.id ? "true" : undefined}
                  className={cn(
                    "-ms-px flex items-baseline justify-between gap-2 border-s-[3px] py-1.5 ps-4 leading-snug hover:underline",
                    current === part.id ? "border-ink" : "border-transparent",
                  )}
                >
                  <span>{short(part.title)}</span>
                  {readSet.has(part.id) && <Tick label={t("lesson.read")} />}
                </a>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-small text-soft">
            {t("lesson.partsRead").replace("{n}", num(read)).replace("{total}", num(parts.length))}
          </p>
        </div>
      </nav>

      <article className="min-w-0">
        <header id={`${id}-overview`}>
          <div className="flex flex-wrap items-baseline gap-x-8">
            <h1 className="text-h1 font-bold">{curly(title)}</h1>
            <p className="text-h2 text-soft" lang={isAr ? "en" : "ar"} dir={isAr ? "ltr" : "rtl"}>
              {curly(other)}
            </p>
          </div>
          <Paragraph className="mt-5">{intro}</Paragraph>
          <nav aria-label={t("lesson.contents")} className="mt-5 flex flex-wrap gap-x-5 lg:hidden print:hidden">
            {parts.map((part) => (
              <a key={part.id} href={`#${part.id}`} className="link inline-flex min-h-tap items-center">
                {short(part.title)}
              </a>
            ))}
          </nav>
        </header>

        {children}

        <footer className="mt-24 border-t border-ink pt-8 print:hidden">
          <div className="flex flex-wrap gap-4">
            <ButtonLink href={`/practice/${id}`} size="lg">
              {t("learn.practiceThisModule")}
            </ButtonLink>
            <Button variant="outline" size="lg" onClick={() => markLessonComplete(id, main)} disabled={done}>
              {done ? t("common.completed") : t("common.markComplete")}
            </Button>
          </div>
          <p className="mt-8 flex flex-wrap gap-x-10 gap-y-2">
            {at > 0 && (
              <span>
                {t("lesson.before")}{" "}
                <Link href={`/learn/${LESSONS[at - 1].id}`} className="link">
                  {name(at - 1)}
                </Link>
              </span>
            )}
            {at < LESSONS.length - 1 && (
              <span>
                {t("lesson.after")}{" "}
                <Link href={`/learn/${LESSONS[at + 1].id}`} className="link">
                  {name(at + 1)}
                </Link>
              </span>
            )}
          </p>
          <Sources
            lesson={sources}
            names={{ ...Object.fromEntries(parts.map((part) => [part.id, part.title])), ...names }}
            className="mt-12"
          />
        </footer>
      </article>
    </div>
  );
}

function Tick({ label }: { label: string }) {
  return (
    <svg width="0.8em" height="0.8em" viewBox="0 0 16 16" role="img" aria-label={label} className="shrink-0 text-soft">
      <path d="M2 8.5 6 13 14 3" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}
