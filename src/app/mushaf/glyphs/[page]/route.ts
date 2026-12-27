import { glyphLine } from "@/lib/mushaf-glyphs";
import { TOTAL_MUSHAF_PAGES } from "@/lib/navigation";

// One small file for each page, for the verses that a drill or a search shows. The reader's own page has its
// glyphs with it.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return Array.from({ length: TOTAL_MUSHAF_PAGES }, (_, i) => ({ page: String(i + 1) }));
}

export async function GET(_: Request, { params }: { params: Promise<{ page: string }> }) {
  const { page } = await params;
  return new Response(glyphLine(Number(page)), { headers: { "content-type": "application/json" } });
}
