import { readFileSync } from "node:fs";
import { join } from "node:path";
import { MODULES } from "@/components/layout/nav-data";

export const dynamic = "force-static";

export function GET() {
  const worker = readFileSync(join(process.cwd(), "scripts", "sw-template.js"), "utf8")
    .replace("__BUILD_VERSION__", `b${Date.now()}`)
    .replace("__LESSONS__", MODULES.map((m) => m.id).join(","));
  return new Response(worker, {
    headers: {
      "Content-Type": "text/javascript; charset=utf-8",
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Service-Worker-Allowed": "/",
    },
  });
}
