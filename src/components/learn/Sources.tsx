"use client";

import review from "@/data/content-review.json";
import { BOOKS } from "@/data/books";
import { useTranslation } from "@/lib/i18n";
import { cn, curly, toArabicIndic } from "@/lib/utils";

const ENTRIES = Object.entries(review.entries as Record<string, { book: string | string[] } | null>);

// "p. 61 (rule 20)" or "1/178-179"
function placeInArabic(place: string): string {
  return toArabicIndic(
    place
      .replaceAll("p. ", "ص ")
      .replace("rules ", "الأحكام ")
      .replace("rule ", "الحكم ")
      .replace("the small seen over a saad", "السين الصغيرة فوق الصاد")
      .replaceAll(", ", "، "),
  );
}

/** Says who has checked the lessons and who hasn't. Under a lesson, the books of each rule open below it. */
export function Sources({ lesson, names, className }: { lesson?: string; names?: Record<string, string>; className?: string }) {
  const { t, isAr } = useTranslation();
  const entries = lesson ? ENTRIES.filter(([key]) => key === lesson || key.startsWith(`${lesson}/`)) : [];

  return (
    <div className={cn("max-w-read text-small text-soft", className)}>
      <p>{t("lesson.unchecked")}</p>
      {entries.length > 0 && (
        <details className="mt-1">
          <summary className="inline-flex min-h-tap cursor-pointer items-center underline decoration-1 underline-offset-[0.22em]">
            {t("lesson.books")}
          </summary>
          <dl>
            {entries.map(([key, entry]) => (
              <div key={key} className="mt-3">
                <dt className="font-bold">{curly(names?.[key.slice(lesson!.length + 1)] ?? t("lesson.wholeLesson"))}</dt>
                {[entry?.book ?? []].flat().map((line) => <Book key={line} line={line} isAr={isAr} />)}
              </div>
            ))}
          </dl>
        </details>
      )}
    </div>
  );
}

function Book({ line, isAr }: { line: string; isAr: boolean }) {
  const [title, author, ...rest] = line.split(", ");
  const book = BOOKS[title];
  const place = rest.join(", ");
  const name = isAr && book ? book.title : curly(title);
  return (
    <dd>
      {book?.shamela ? (
        <a href={`https://shamela.ws/book/${book.shamela}`} className="link">
          {name}
        </a>
      ) : (
        name
      )}
      {isAr && book ? `، ${book.author}` : `, ${curly(author)}`}
      {place && (isAr ? `، ${placeInArabic(place)}` : `, ${place}`)}
    </dd>
  );
}
