"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { LESSONS } from "@/components/home/LessonList";
import { SurahName } from "@/components/quran/SurahName";
import { WholeVerse } from "@/components/quran/WholeVerse";
import { Button } from "@/components/ui/Button";
import { Check } from "@/components/ui/Check";
import { Pick, Sentence } from "@/components/ui/Sentence";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useMemorization } from "@/hooks/useMemorization";
import { useSettings } from "@/hooks/useSettings";
import { useSmall } from "@/hooks/useSmall";
import { useCount } from "@/lib/count";
import { useTranslation } from "@/lib/i18n";
import { pageForVerse } from "@/lib/navigation";
import { searchVerses, type VerseSearchResult } from "@/lib/quran-api";
import type { SearchResult } from "@/lib/search";
import { cn, curly, surahName, toArabicIndic } from "@/lib/utils";
import surahIndex from "@/data/content/surah-index.json";
import type { SurahHeader } from "@/lib/types";

const SURAHS = surahIndex as SurahHeader[];
const KINDS = ["all", "verses", "surah", "module", "rule", "waqf-symbol"] as const;
type Kind = (typeof KINDS)[number];
/** So many of the site's own results stand over the verses on a phone. */
const FEW = 5;
const EXAMPLES = { en: ["2:255", "Yusuf", "qalqalah", "mercy"], ar: ["٢:٢٥٥", "يوسف", "القلقلة", "الرحمن الرحيم"] };

/** Surahs, lessons, rules and verses, as somebody types. */
export function Search() {
  const { t, lang, isAr } = useTranslation();
  const { settings } = useSettings();
  const count = useCount();
  const small = useSmall();
  const { memorized } = useMemorization();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<Kind>("all");
  const [onlyKnown, setOnlyKnown] = useState(false);
  const [allOnSite, setAllOnSite] = useState(false);
  const typed = query.trim();
  const settled = useDebouncedValue(typed, 350);
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));

  // The words are in the address, so that somebody who comes back from a verse finds the same results.
  useEffect(() => setQuery(new URLSearchParams(window.location.search).get("q") ?? ""), []);
  useEffect(() => {
    if (settled) window.history.replaceState(null, "", `?q=${encodeURIComponent(settled)}`);
  }, [settled]);

  // Comes after the page, because it brings the text of every lesson with it.
  const [searchSite, setSearchSite] = useState<((query: string, limit: number) => SearchResult[]) | null>(null);
  useEffect(() => {
    import("@/lib/search").then(({ search }) => setSearchSite(() => search));
  }, []);
  const site = useMemo(() => searchSite?.(typed, 30) ?? [], [searchSite, typed]);
  const reference = site[0]?.kind === "verse" ? site[0].id.replace("verse-", "") : null;

  const { verses, total, state, more, again } = useVerses(reference ? "" : settled, settings.translationId ?? 20);
  const shownVerses: VerseSearchResult[] = reference ? [{ verseKey: reference, text: "" }] : verses.filter(({ verseKey }) => !onlyKnown || memorized.has(verseKey));
  const onSite = site.filter((result) => result.kind !== "verse" && (kind === "all" || result.kind === kind));
  const withVerses = kind === "all" || kind === "verses";
  const versesToShow = withVerses && typed.length >= 2 && (shownVerses.length > 0 || state === "loading" || state === "failed");
  const nothing = typed.length >= 2 && onSite.length === 0 && (!withVerses || (shownVerses.length === 0 && state !== "loading" && state !== "failed" && settled === typed));

  return (
    <div className="pb-10 pt-8 sm:pt-10">
      <h1 className="text-h1 font-bold">{t("search.title")}</h1>
      <input
        type="search"
        autoFocus
        className="field mt-5 text-h3 leading-normal"
        value={query}
        dir={query ? "auto" : undefined}
        onChange={(event) => {
          setQuery(event.target.value);
          setAllOnSite(false);
        }}
        aria-label={t("search.title")}
        aria-describedby="search-intro"
      />

      {typed.length < 2 ? (
        <p id="search-intro" className="mt-4 max-w-read">
          {t("search.intro")}{" "}
          <Sentence
            text={t("search.try")}
            parts={{
              examples: EXAMPLES[lang].map((example, i) => (
                <Fragment key={example}>
                  {i > 0 && (isAr ? "، " : ", ")}
                  <button type="button" className="link" onClick={() => setQuery(example)}>
                    {example}
                  </button>
                </Fragment>
              )),
            }}
          />
        </p>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-x-10">
          <p className="py-2">
            <Sentence
              text={t("search.show")}
              parts={{ what: <Pick label={t("search.showLabel")} value={kind} options={KINDS.map((value) => ({ value, label: t(`search.what.${value}`) }))} onChange={setKind} /> }}
            />
          </p>
          {memorized.size > 0 && withVerses && (
            <Check checked={onlyKnown} onChange={setOnlyKnown}>
              {t("search.onlyKnown")}
            </Check>
          )}
        </div>
      )}

      {nothing && (
        <p className="mt-6" role="status">
          {t("search.none")}
        </p>
      )}

      <div className={cn("mt-6 gap-x-16", versesToShow && onSite.length > 0 && "lg:grid lg:grid-cols-[22rem_minmax(0,1fr)]")}>
        {onSite.length > 0 && (
          <section className="max-lg:mb-12">
            <h2 className="text-h3 font-bold">{t("search.onSite")}</h2>
            <ul className={cn("mt-3 border-b border-line", !versesToShow && "gap-x-14 md:columns-2")}>
              {(small && withVerses && !allOnSite ? onSite.slice(0, FEW) : onSite).map((result) => (
                <SiteResult key={result.id} result={result} />
              ))}
            </ul>
            {small && withVerses && !allOnSite && onSite.length > FEW && (
              <Button variant="ghost" className="mt-1" onClick={() => setAllOnSite(true)}>
                {t("search.allOnSite").replace("{n}", num(onSite.length))}
              </Button>
            )}
          </section>
        )}

        {versesToShow && (
          <section className="min-w-0" aria-busy={state === "loading"}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-6">
              <h2 className="text-h3 font-bold">{t("search.inVerses")}</h2>
              {total > shownVerses.length && <p className="text-soft">{t("search.found").replace("{n}", num(shownVerses.length)).replace("{verses}", count("verse", total, true))}</p>}
            </div>
            <ul className="mt-3">
              {shownVerses.map(({ verseKey, text }) => {
                const [surah, ayah] = verseKey.split(":").map(Number);
                return (
                  <li key={verseKey} className="border-t border-line py-5">
                    <h3 className="font-bold">
                      <Link href={`/mushaf/page/${pageForVerse(surah, ayah)}?v=${verseKey}`} className="link">
                        {surahName(SURAHS[surah - 1], isAr)} {isAr ? toArabicIndic(verseKey) : verseKey}
                      </Link>
                    </h3>
                    <WholeVerse verseKey={verseKey} min={small ? 28 : 32} max={small ? 34 : 40} align="start" className="mt-1" />
                    {text && (
                      <p className="mt-2 max-w-read" dir="auto">
                        <Found text={text} />
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
            {state === "loading" && <p className="py-3 text-soft">{t("search.searching")}</p>}
            {state === "failed" && (
              <p className="py-3">
                {t("search.failed")}{" "}
                <Button variant="ghost" onClick={again}>
                  {t("player.tryAgain")}
                </Button>
              </p>
            )}
            {state === "done" && verses.length < total && (
              <Button variant="outline" className="mt-2" onClick={more}>
                {t("search.more")}
              </Button>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

type State = "idle" | "loading" | "failed" | "done";

/** The verses that Quran.com finds, a page at a time. */
function useVerses(query: string, translation: number) {
  const [found, setFound] = useState<{ query: string; verses: VerseSearchResult[]; total: number }>({ query: "", verses: [], total: 0 });
  const [state, setState] = useState<State>("idle");
  const [ask, setAsk] = useState({ page: 1, tries: 0 });
  const [asked, setAsked] = useState(query);
  if (asked !== query) {
    setAsked(query);
    setAsk({ page: 1, tries: 0 });
  }

  useEffect(() => {
    if (query.length < 2) {
      setFound({ query, verses: [], total: 0 });
      setState("idle");
      return;
    }
    let alive = true;
    setState("loading");
    searchVerses(query, translation, ask.page).then(
      ({ verses, total }) => {
        if (!alive) return;
        // A verse can come twice, once for its Arabic and once for the translation.
        setFound((before) => {
          const kept = ask.page > 1 && before.query === query ? before.verses : [];
          return { query, total, verses: [...kept, ...verses.filter(({ verseKey }) => !kept.some((own) => own.verseKey === verseKey))] };
        });
        setState("done");
      },
      () => alive && setState("failed"),
    );
    return () => {
      alive = false;
    };
  }, [query, translation, ask]);

  const own = found.query === query ? found : { verses: [], total: 0 };
  return { ...own, state, more: () => setAsk({ page: ask.page + 1, tries: 0 }), again: () => setAsk({ ...ask, tries: ask.tries + 1 }) };
}

/** A translation as it came, with the words that were looked for in bold. It's cut at its tags and never put in the page as markup. */
function Found({ text }: { text: string }) {
  return text
    .replace(/<sup[^>]*>.*?<\/sup>/g, "")
    .split(/(<em>.*?<\/em>)/)
    .map((piece, i) => (i % 2 === 1 ? <b key={i}>{piece.replace(/<[^>]*>/g, "")}</b> : <Fragment key={i}>{piece.replace(/<[^>]*>/g, "")}</Fragment>));
}

function SiteResult({ result }: { result: SearchResult }) {
  const { t, isAr } = useTranslation();
  const title = curly(isAr ? result.title.ar : result.title.en);
  const surah = result.kind === "surah" ? SURAHS[Number(result.id.split("-")[1]) - 1] : null;
  const lesson = LESSONS.find(({ id }) => result.href.startsWith(`/learn/${id}`));
  const about = t(`search.kind.${result.kind}`).replace("{lesson}", lesson ? curly(isAr ? lesson.title_ar : lesson.title_en) : "");
  return (
    <li className="break-inside-avoid border-t border-line">
      <Link href={result.href} className="group flex min-h-tap items-center justify-between gap-x-5 py-1.5">
        <span>
          <span className="block font-bold leading-tight underline-offset-4 group-hover:underline">{surah ? `${isAr ? toArabicIndic(surah.number) : surah.number}. ${surahName(surah, isAr)}` : title}</span>
          <span className="block text-small text-soft">{about}</span>
        </span>
        {surah && !isAr && <SurahName surah={surah} className="text-[2rem]" />}
      </Link>
    </li>
  );
}
