import surahIndex from "@/data/content/surah-index.json";
import learningPath from "@/data/content/learning-path.json";
import noonData from "@/data/content/noon-sakinah-tanween.json";
import meemData from "@/data/content/meem-sakinah.json";
import ghunnahData from "@/data/content/ghunnah.json";
import qalqalahData from "@/data/content/qalqalah.json";
import maddData from "@/data/content/madd-rules.json";
import laamRaaData from "@/data/content/laam-raa-rules.json";
import tafkheemData from "@/data/content/tafkheem-tarqeeq.json";
import waqfData from "@/data/content/waqf-symbols.json";
import makharijData from "@/data/content/makharij.json";
import { ayahCountForSurah, pageForVerse } from "./navigation";
import type { LearningModule, SurahHeader } from "./types";

export type SearchResultKind = "surah" | "verse" | "module" | "rule" | "waqf-symbol";

export interface SearchResult {
  id: string;
  kind: SearchResultKind;
  href: string;
  title: { en: string; ar: string };
  subtitle?: { en: string; ar?: string };
  // What a query is matched against, title included.
  haystack: string;
}

// Drops hamzas, vowel marks, accents and apostrophes, so a name typed the quick way still matches.
function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036F\u0610-\u061A\u0621\u0640\u064B-\u065F\u0670\u06D6-\u06ED'\u2018\u2019\u02BB-\u02BF]/g, "")
    .replace(/\u0671/g, "\u0627")
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .toLowerCase();
}

function haystack(...fields: (string | number | undefined)[]): string {
  return fold(fields.filter((f) => f !== undefined).join(" "));
}

interface RuleLike {
  id: string;
  title_en: string;
  title_ar: string;
  description?: string;
  description_ar?: string;
}

const surahs = surahIndex as SurahHeader[];
const modules = learningPath.modules as LearningModule[];

function pushRule(out: SearchResult[], moduleId: string, rule: RuleLike): void {
  out.push({
    id: `${moduleId}#${rule.id}`,
    kind: "rule",
    href: `/learn/${moduleId}#${rule.id}`,
    title: { en: rule.title_en, ar: rule.title_ar },
    subtitle: { en: rule.description ?? "", ar: rule.description_ar },
    haystack: haystack(rule.id, rule.title_en, rule.title_ar, rule.description, rule.description_ar),
  });
}

let cachedIndex: SearchResult[] | null = null;

function getSearchIndex(): SearchResult[] {
  if (cachedIndex) return cachedIndex;
  const out: SearchResult[] = [];

  for (const s of surahs) {
    out.push({
      id: `surah-${s.number}`,
      kind: "surah",
      href: `/mushaf/surah/${s.number}`,
      title: { en: `${s.number}. ${s.nameSimple}`, ar: `${s.number}. ${s.nameArabic}` },
      subtitle: { en: `${s.versesCount} verses`, ar: `${s.versesCount} آية` },
      haystack: haystack(s.number, s.nameSimple, s.nameArabic),
    });
  }

  for (const m of modules) {
    out.push({
      id: `module-${m.id}`,
      kind: "module",
      href: `/learn/${m.id}`,
      title: { en: m.title_en, ar: m.title_ar },
      subtitle: { en: m.description, ar: m.description_ar },
      haystack: haystack(m.id, m.title_en, m.title_ar, m.description, m.description_ar),
    });
  }

  for (const r of noonData.rules) {
    pushRule(out, "noon-sakinah", r);
    if (r.subtypes) for (const st of r.subtypes) pushRule(out, "noon-sakinah", st as RuleLike);
  }
  for (const r of meemData.rules) pushRule(out, "meem-sakinah", r);
  for (const r of ghunnahData.rules) pushRule(out, "ghunnah", r);
  for (const r of qalqalahData.levels) pushRule(out, "qalqalah", r as RuleLike);
  for (const r of maddData.types) pushRule(out, "madd", r as RuleLike);
  for (const section of laamRaaData.sections) {
    pushRule(out, "laam-raa", section as RuleLike);
    if (section.subtypes) for (const st of section.subtypes) pushRule(out, "laam-raa", st as RuleLike);
  }

  out.push({
    id: "tafkheem-tarqeeq#always-heavy",
    kind: "rule",
    href: "/learn/tafkheem-tarqeeq#always-heavy",
    title: { en: tafkheemData.always_heavy.title_en, ar: tafkheemData.always_heavy.title_ar },
    haystack: haystack(tafkheemData.always_heavy.title_en, tafkheemData.always_heavy.title_ar),
  });
  out.push({
    id: "tafkheem-tarqeeq#always-light",
    kind: "rule",
    href: "/learn/tafkheem-tarqeeq#always-light",
    title: { en: tafkheemData.always_light.title_en, ar: tafkheemData.always_light.title_ar },
    haystack: haystack(tafkheemData.always_light.title_en, tafkheemData.always_light.title_ar, tafkheemData.always_light.description),
  });
  out.push({
    id: "tafkheem-tarqeeq#variable-letters",
    kind: "rule",
    href: "/learn/tafkheem-tarqeeq#variable-letters",
    title: { en: tafkheemData.variable_letters.title_en, ar: tafkheemData.variable_letters.title_ar },
    haystack: haystack(tafkheemData.variable_letters.title_en, tafkheemData.variable_letters.title_ar),
  });

  for (const sym of waqfData.symbols) {
    out.push({
      id: `waqf-${sym.id}`,
      kind: "waqf-symbol",
      href: `/learn/waqf#${sym.id}`,
      title: { en: sym.title_en, ar: sym.title_ar },
      subtitle: { en: sym.description, ar: sym.description_ar },
      haystack: haystack(sym.id, sym.symbol, sym.title_en, sym.title_ar, sym.description, sym.description_ar),
    });
  }

  for (const region of makharijData.regions) {
    out.push({
      id: `makharij-${region.id}`,
      kind: "rule",
      href: `/learn/makharij#${region.id}`,
      title: { en: region.title_en, ar: region.title_ar },
      subtitle: { en: region.description, ar: region.description_ar },
      haystack: haystack(region.id, region.title_en, region.title_ar, region.description, region.description_ar),
    });
  }

  cachedIndex = out;
  return out;
}

// "18:10" is a verse, whatever else it might match.
function verseResult(query: string): SearchResult | null {
  const match = /^(\d{1,3}):(\d{1,3})$/.exec(query);
  if (!match) return null;
  const [surah, ayah] = [Number(match[1]), Number(match[2])];
  const meta = surahs.find((s) => s.number === surah);
  if (!meta || ayah < 1 || ayah > ayahCountForSurah(surah)) return null;
  return {
    id: `verse-${surah}:${ayah}`,
    kind: "verse",
    href: `/mushaf/page/${pageForVerse(surah, ayah)}?v=${surah}:${ayah}`,
    title: { en: `${meta.nameSimple} ${surah}:${ayah}`, ar: `${meta.nameArabic} ${surah}:${ayah}` },
    haystack: query,
  };
}

export function search(query: string, limit = 20): SearchResult[] {
  const q = fold(query).trim();
  if (q.length < 2) return [];
  const verse = verseResult(q);
  if (verse) return [verse];

  const tokens = q.split(/\s+/);
  const scored: { result: SearchResult; score: number }[] = [];
  for (const result of getSearchIndex()) {
    const titles = [fold(result.title.en), fold(result.title.ar)];
    let score = 0;
    if (titles.some((title) => title.includes(q))) score += 50;
    if (tokens.every((token) => titles.some((title) => title.includes(token)))) score += 25;
    if (tokens.every((token) => result.haystack.includes(token))) score += 10;
    if (score > 0) scored.push({ result, score });
  }
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ result }) => result);
}
