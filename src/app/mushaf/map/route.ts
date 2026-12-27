import { parsePage } from "@/lib/glyphs";
import { rawGlyphPage } from "@/lib/mushaf-glyphs";
import { mapPage } from "@/lib/mushaf-map";
import { TOTAL_MUSHAF_PAGES } from "@/lib/navigation";

/** Every page's lines and verses, for the drawing on the page about memorizing. */
export const dynamic = "force-static";

export function GET() {
  return Response.json(Array.from({ length: TOTAL_MUSHAF_PAGES }, (_, i) => mapPage(parsePage(rawGlyphPage(i + 1)))));
}
