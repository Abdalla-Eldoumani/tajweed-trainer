import { notFound } from "next/navigation";
import { preload } from "react-dom";
import { MushafReader } from "@/components/mushaf/MushafReader";
import { rawGlyphPage } from "@/lib/mushaf-glyphs";
import { TOTAL_MUSHAF_PAGES } from "@/lib/navigation";
import { pageFontUrl } from "@/lib/page-font";
import { getChaptersIndex, getTajweedPage } from "@/lib/quran-api";
import { textWords } from "@/lib/text-inks";
import { getVerseSnapshot } from "@/lib/verse-snapshots";

interface MushafPageRouteProps {
  params: Promise<{ page: string }>;
}

export async function generateStaticParams() {
  // The first pages, the start of every juz, and the last ones. The rest are built when somebody opens them.
  const pages = [1, 2, 3, 4, 5, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282, 302, 322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582, 602, 604];
  return pages.map((p) => ({ page: String(p) }));
}

export const revalidate = 86400;

export async function generateMetadata({ params }: MushafPageRouteProps) {
  const { page } = await params;
  return { title: `Page ${parseInt(page, 10)} | Mushaf | Tajweed Trainer` };
}

export default async function MushafPageRoute({ params }: MushafPageRouteProps) {
  const { page } = await params;
  const number = Number(page);
  if (!/^[1-9]\d*$/.test(page) || number > TOTAL_MUSHAF_PAGES) notFound();

  const glyphs = rawGlyphPage(number);
  const keys = glyphs.v.filter((_, i) => i % 2 === 0).map(String);
  // A failed fetch has to throw. A page that says so would be kept for the whole day.
  const [data, surahs] = await Promise.all([getTajweedPage(number, keys), getChaptersIndex()]);

  // The basmala over a surah is the first verse's own words, without that verse's marker.
  const opens = keys.some((key) => key.endsWith(":1") && key !== "1:1" && key !== "9:1");
  preload(pageFontUrl(number), { as: "font", type: "font/woff2", crossOrigin: "anonymous" });

  return (
    <MushafReader
      key={number}
      page={number}
      glyphs={glyphs}
      basmala={opens ? { glyphs: rawGlyphPage(1).w.slice(0, 4), words: textWords(getVerseSnapshot(1, 1)!.tajweedHtml) } : null}
      data={data}
      surahs={surahs}
    />
  );
}
