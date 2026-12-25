import { notFound } from "next/navigation";
import { MushafReader } from "@/components/mushaf/MushafReader";
import { getTajweedPage, getChaptersIndex } from "@/lib/quran-api";

interface MushafPageRouteProps {
  params: Promise<{ page: string }>;
}

const TOTAL_PAGES = 604;

export async function generateStaticParams() {
  // The first pages, the start of every juz, and the last ones. The rest are built when somebody opens them.
  const pages = [1, 2, 3, 4, 5, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282, 302, 322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582, 602, 604];
  return pages.map((p) => ({ page: String(p) }));
}

export const revalidate = 86400;

export async function generateMetadata({ params }: MushafPageRouteProps) {
  const { page } = await params;
  const pageNum = parseInt(page, 10);
  return {
    title: `Page ${pageNum} | Mushaf | Tajweed Trainer`,
  };
}

export default async function MushafPageRoute({ params }: MushafPageRouteProps) {
  const { page } = await params;
  if (!/^[1-9]\d*$/.test(page)) notFound();
  const pageNum = parseInt(page, 10);
  if (!Number.isInteger(pageNum) || pageNum < 1 || pageNum > TOTAL_PAGES) {
    notFound();
  }

  // A failed fetch has to throw. A page that says so would be kept for the whole day.
  const data = await getTajweedPage(pageNum);
  const surahs = await getChaptersIndex();

  return <MushafReader page={pageNum} data={data} surahs={surahs} />;
}
