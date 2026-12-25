"use client";

import type { ReactNode } from "react";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type RegionId = "al-jawf" | "al-halq" | "al-lisan" | "ash-shafataan" | "al-khayshoom";

const HEAD =
  "M126 48C92 60 74 88 72 114C72 126 66 134 60 145C50 164 31 187 24 200C20 210 28 218 42 218L57 219C55 227 50 232 45 238C39 243 37 249 41 253C46 257 57 258 66 256L68 272C58 270 42 272 41 281C41 290 51 295 55 303C54 311 48 318 48 329C49 344 62 353 80 356C106 360 138 366 152 384C160 396 162 416 162 440L302 440C302 416 304 398 310 380C324 346 346 304 354 256C362 206 356 142 328 98C300 58 244 38 190 40C166 41 144 43 126 48Z";
const NASAL_CAVITY =
  "M48 211C58 188 72 162 96 152C130 138 186 138 220 164C240 180 250 204 252 240C246 222 230 208 208 202C184 197 158 199 132 203C108 207 84 212 66 213C58 213 52 213 48 211Z";
const AIRWAY =
  "M41 253L68 256L76 264L90 244C98 236 106 230 114 227C140 216 172 216 198 228C218 238 230 252 234 270C236 278 246 278 248 270C250 258 250 248 252 240C264 270 272 330 268 440L230 440C228 410 240 384 240 352L236 300L96 300L78 300L70 276L42 274Z";
const THROAT =
  "M248 270C250 262 251 252 252 240C264 270 272 330 268 440L230 440C228 410 240 384 240 352C242 326 242 302 238 278C243 277 247 275 248 270Z";
const THROAT_WALLS = "M252 240C264 270 272 330 268 440M240 352C240 384 228 410 230 440";
const PALATE =
  "M66 218C90 217 112 212 132 208C160 204 188 202 206 207C234 215 249 241 248 269C247 278 237 278 234 270C230 252 218 238 198 228C172 216 140 216 114 227C106 230 98 236 90 243L74 243C73 234 71 226 66 218Z";
const TONGUE =
  "M96 280C98 268 114 260 136 256C164 251 196 254 216 270C232 284 240 312 238 340C237 356 230 366 216 369C192 365 168 352 150 334C134 318 120 309 108 301C99 295 95 288 96 280Z";
const EPIGLOTTIS = "M239 352C233 338 238 322 250 314C252 328 250 342 243 356Z";
const TEETH =
  "M74 243L90 243C90 253 86 262 80 264C75 258 73 250 74 243ZM81 282C87 285 91 293 91 302L77 302C76 294 78 286 81 282Z";
const LIPS =
  "M57 219C55 227 50 232 45 238C39 243 37 249 41 253C46 257 58 259 68 256C72 245 71 231 66 218C63 218.5 60 219 57 219ZM68 273C58 270 40 272 40 281C41 290 51 295 55 303L73 303C75 292 74 281 68 273Z";

interface HeadSectionProps {
  selected: RegionId;
  onSelect: (region: RegionId) => void;
  label: string;
}

/** A head cut down the middle, facing left, with one place of articulation filled in. */
export function HeadSection({ selected, onSelect, label }: HeadSectionProps) {
  const { t } = useTranslation();

  const region = (id: RegionId, resting: string, children: ReactNode) => (
    <g
      onClick={() => onSelect(id)}
      className={cn("cursor-pointer transition-colors", selected === id ? "fill-[var(--primary)]" : resting)}
    >
      {children}
    </g>
  );
  const on = (id: RegionId) => (selected === id ? "fill-bg" : undefined);

  return (
    <svg viewBox="-40 36 400 404" className="w-full h-auto" role="img" aria-label={label} direction="ltr">
      <g strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" className="stroke-text-muted">
        <path d={HEAD} className="fill-bg-subtle" />
        {region("al-khayshoom", "fill-bg-card", <path d={NASAL_CAVITY} />)}
        {region("al-jawf", "fill-bg-card", <path d={AIRWAY} stroke="none" />)}
        {region("al-halq", "fill-transparent", <path d={THROAT} stroke="none" />)}
        <path d={THROAT_WALLS} fill="none" />
        <path d={PALATE} className="fill-border" />
        {region("al-lisan", "fill-border", <path d={TONGUE} />)}
        <path d={EPIGLOTTIS} className="fill-border" />
        <path d={TEETH} className="fill-bg-card" />
        {region("ash-shafataan", "fill-border", <path d={LIPS} />)}
      </g>
      <path d="M-6 264H34M264 212L230 217M84 322V304M284 312H262" fill="none" className="stroke-text" />
      <g className="pointer-events-none fill-text text-[15px]">
        <text x="156" y="176" textAnchor="middle" className={on("al-khayshoom")}>{t("makharij.part.nose")}</text>
        <text x="172" y="308" textAnchor="middle" className={on("al-lisan")}>{t("makharij.part.tongue")}</text>
        <text x="-10" y="269" textAnchor="end">{t("makharij.part.lips")}</text>
        <text x="268" y="216">{t("makharij.part.palate")}</text>
        <text x="84" y="336" textAnchor="middle">{t("makharij.part.teeth")}</text>
        <text x="288" y="317">{t("makharij.part.throat")}</text>
      </g>
    </svg>
  );
}
