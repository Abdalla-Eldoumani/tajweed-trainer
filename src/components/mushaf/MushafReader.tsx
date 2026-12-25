"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ButtonLink } from "@/components/ui/Button";
import { useSettings } from "@/hooks/useSettings";
import { useTranslation } from "@/lib/i18n";
import { usePlayer } from "@/hooks/usePlayer";
import { useMemorization } from "@/hooks/useMemorization";
import { pageForJuz, pageForSurah, surahForPage, TOTAL_JUZ } from "@/lib/navigation";
import { clampJuz } from "@/lib/validate";
import { setLastRead } from "@/lib/storage";
import { toArabicIndic, cn } from "@/lib/utils";
import { ColorLegend } from "@/components/learn/ColorLegend";
import { MushafPage } from "./MushafPage";
import { MushafResumeBar } from "./MushafResumeBar";
import { ErrorLine, VerseOverlay } from "./VerseOverlay";
import { ReaderPalette } from "./ReaderPalette";
import { VerseSelectionProvider, useVerseSelectionState } from "./useVerseSelection";
import type { MushafPageData, SurahHeader } from "@/lib/types";
import { getColorForClass } from "@/lib/tajweed-colors";

interface MushafReaderProps {
  page: number;
  data: MushafPageData;
  surahs: SurahHeader[];
}

const TOTAL_PAGES = 604;

const DRILL_CLASSES = [
  "ghunnah",
  "idgham_ghunnah",
  "idgham_wo_ghunnah",
  "idgham_shafawi",
  "ikhafa",
  "ikhafa_shafawi",
  "iqlab",
  "qalaqah",
  "madda_normal",
  "madda_necessary",
] as const;

const ChevronStart = ({ className }: { className?: string }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
    <polyline points="15 18 9 12 15 6" />
  </svg>
);

const ChevronEnd = ({ className }: { className?: string }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

const BookmarkIcon = ({ filled }: { filled: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
  </svg>
);

const EyeIcon = ({ closed }: { closed: boolean }) => (
  closed ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
);

const PlaySolid = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M8 5v14l11-7z" />
  </svg>
);

const PauseSolid = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M7 5h4v14H7zM13 5h4v14h-4z" />
  </svg>
);

const FocusIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="7" />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
    <line x1="12" y1="2" x2="12" y2="4" />
    <line x1="12" y1="20" x2="12" y2="22" />
    <line x1="2" y1="12" x2="4" y2="12" />
    <line x1="20" y1="12" x2="22" y2="12" />
  </svg>
);

const FollowAlongIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="4" y1="8" x2="20" y2="8" />
    <line x1="4" y1="12" x2="14" y2="12" />
    <line x1="4" y1="16" x2="11" y2="16" />
    <line x1="14" y1="16" x2="20" y2="16" />
  </svg>
);

const CoverPageIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="4" y="3" width="16" height="18" rx="2" />
    <path d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v6H4z" fill="currentColor" stroke="none" />
    <line x1="12" y1="11" x2="12" y2="14" />
  </svg>
);

const SearchIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const PaletteIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="13.5" cy="6.5" r="0.5" fill="currentColor" />
    <circle cx="17.5" cy="10.5" r="0.5" fill="currentColor" />
    <circle cx="8.5" cy="7.5" r="0.5" fill="currentColor" />
    <circle cx="6.5" cy="12.5" r="0.5" fill="currentColor" />
    <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125 0-.926.746-1.688 1.688-1.688H16c3.314 0 6-2.686 6-6 0-4.972-4.5-9-10-9z" />
  </svg>
);

const CONTROL =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 min-h-[44px] min-w-[44px] text-micro transition-colors disabled:opacity-50 disabled:pointer-events-none";
const CONTROL_IDLE = "bg-bg-card border-border text-text-muted hover:bg-bg-subtle hover:text-text";
const CONTROL_ON = "bg-primary/15 border-primary/40 text-primary dark:text-primary-light";
const SELECT = cn(CONTROL, CONTROL_IDLE, "text-text");

interface ToolToggleProps {
  on: boolean;
  onToggle: () => void;
  icon: ReactNode;
  label: string;
  /** What the next press does, for screen readers. */
  action: string;
  hint: string;
  disabled?: boolean;
  controls?: string;
}

function ToolToggle({ on, onToggle, icon, label, action, hint, disabled, controls }: ToolToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      aria-label={action}
      aria-pressed={on}
      aria-expanded={controls ? on : undefined}
      aria-controls={controls}
      title={hint}
      className={cn(CONTROL, on ? CONTROL_ON : CONTROL_IDLE)}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

export function MushafReader({ page, data, surahs }: MushafReaderProps) {
  const { settings, updateSettings } = useSettings();
  const { t, isAr } = useTranslation();
  const router = useRouter();
  const { count: memorizedCount, mounted: memMounted } = useMemorization();
  const [mounted, setMounted] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [memorizationMode, setMemorizationMode] = useState(false);
  const [coverPageMode, setCoverPageMode] = useState(false);
  const [revealAsRecited, setRevealAsRecited] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [followAlong, setFollowAlong] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [drill, setDrill] = useState("");
  const [legendOpen, setLegendOpen] = useState(false);
  const [targetVerseKey, setTargetVerseKey] = useState<string | null>(null);
  const [selectedVerse, setSelectedVerse] = useState<string | null>(null);
  const selection = useVerseSelectionState();
  useEffect(() => setMounted(true), []);

  // The loop lives in the player, which outlives this page, so end it on the way out.
  useEffect(() => {
    return () => {
      if (usePlayer.getState().loopSelection) usePlayer.getState().setLoopSelection(false);
    };
  }, []);

  // Keep the open panel on the verse being recited, unless the reader opened a
  // different one. A string, because an object here would re-render on every tick.
  const playingVerse = usePlayer((s) => {
    const cur = s.queue[s.index];
    return cur ? `${cur.surah}:${cur.ayah}` : null;
  });
  const playerStatus = usePlayer((s) => s.status);
  const playerMode = usePlayer((s) => s.mode);
  const playerError = usePlayer((s) => s.error);
  const followedVerseRef = useRef<string | null>(null);
  useEffect(() => {
    const prev = followedVerseRef.current;
    followedVerseRef.current = playingVerse;
    if (!selectedVerse || !playingVerse) return;
    if (playerStatus !== "playing" && playerStatus !== "loading") return;
    if (playingVerse !== prev && selectedVerse === prev) {
      setSelectedVerse(playingVerse);
    }
  }, [playingVerse, playerStatus, selectedVerse]);

  const playOptions = (surah: number) => {
    const header = surahs.find((s) => s.number === surah);
    return {
      reciter: settings.reciter,
      speed: settings.playbackSpeed,
      surahName: header ? (isAr ? header.nameArabic : header.nameSimple) : null,
    };
  };

  // A lesson links here as ?v=surah:ayah. Read once, from the address, because
  // useSearchParams would stop the page from being built ahead.
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get("v");
    if (!v || !/^\d{1,3}:\d{1,3}$/.test(v)) return;
    setTargetVerseKey(v);
    const [s, a] = v.split(":").map(Number);
    usePlayer.getState().playVerse(s, a, playOptions(s));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    updateSettings({ lastMushafPage: page });
    const first = data.verses[0];
    if (first) setLastRead(`${first.surah}:${first.ayah}`, page);
  }, [page, data, updateSettings]);

  // Turning a page never loads its address, so ask the service worker to keep it for offline.
  useEffect(() => {
    navigator.serviceWorker?.ready.then((r) => r.active?.postMessage({ save: `/mushaf/page/${page}` }));
  }, [page]);

  // The arrow that points the way the pages turn: left is forward in Arabic.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Alt+Left is the browser's Back, and inside a panel the arrows belong to its controls.
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target instanceof Element && e.target.closest("input, select, textarea, [role=dialog]")) return;
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const forward = (e.key === "ArrowRight") !== isAr;
      const next = Math.min(TOTAL_PAGES, Math.max(1, page + (forward ? 1 : -1)));
      router.push(`/mushaf/page/${next}`);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [page, isAr, router]);

  // Most pages are rendered on the first visit, so fetch the neighbours early.
  useEffect(() => {
    if (page > 1) router.prefetch(`/mushaf/page/${page - 1}`);
    if (page < TOTAL_PAGES) router.prefetch(`/mushaf/page/${page + 1}`);
  }, [page, router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const bookmarks = useMemo(() => settings.mushafBookmarks ?? [], [settings.mushafBookmarks]);
  const isBookmarked = mounted && bookmarks.includes(page);

  const toggleBookmark = () => {
    const next = isBookmarked ? bookmarks.filter((p) => p !== page) : [...bookmarks, page].sort((a, b) => a - b);
    updateSettings({ mushafBookmarks: next });
  };

  const playSingleVerse = (sv: number, av: number) => usePlayer.getState().playVerse(sv, av, playOptions(sv));

  const playFromVerse = (sv: number, av: number) => {
    const header = surahs.find((s) => s.number === sv);
    if (header) usePlayer.getState().playSurah(sv, av, header.versesCount, playOptions(sv));
  };

  const currentSurah = data.surahsOnPage[0]?.number ?? surahForPage(page)?.number ?? data.verses[0]?.surah ?? 1;
  const currentJuz = clampJuz(data.juzNumber);
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));

  const firstSurah = data.verses[0]?.surah ?? currentSurah;
  const playing = playerStatus === "playing" || playerStatus === "loading";
  const halfway = playerStatus === "paused" && playerMode === "continuous" && !!playingVerse?.startsWith(`${firstSurah}:`);
  const playLabel = t(playing ? "player.pause" : halfway ? "player.play" : "mushaf.playSurah");
  const onPlay = () => {
    if (playing) usePlayer.getState().pause();
    else if (halfway) usePlayer.getState().resume();
    else playFromVerse(firstSurah, 1);
  };
  const recallDisabled = memMounted && memorizedCount === 0;

  const pageLink = (to: number, label: string, icon: ReactNode) => (
    <ButtonLink
      href={`/mushaf/page/${Math.min(TOTAL_PAGES, Math.max(1, to))}`}
      variant="outline"
      size="sm"
      aria-disabled={to < 1 || to > TOTAL_PAGES}
      aria-label={label}
      className={cn("px-0", (to < 1 || to > TOTAL_PAGES) && "pointer-events-none opacity-40")}
    >
      {icon}
    </ButtonLink>
  );

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPlay}
            aria-label={playLabel}
            title={playLabel}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary text-on-primary px-3 min-h-[44px] min-w-[44px] text-small font-medium hover:bg-primary-weak dark:bg-gold dark:text-ink dark:hover:bg-gold-deep transition-colors"
          >
            {playing ? <PauseSolid /> : <PlaySolid />}
            <span className="hidden sm:inline">{playLabel}</span>
          </button>
          {pageLink(page - 1, t("mushaf.previousPage"), <ChevronStart className="rtl:-scale-x-100" />)}
          <h1 className="text-small font-bold tabular-nums whitespace-nowrap">
            {t("mushaf.pageNumber")} {num(page)}
          </h1>
          {pageLink(page + 1, t("mushaf.nextPage"), <ChevronEnd className="rtl:-scale-x-100" />)}
          <button
            type="button"
            onClick={() => setToolsOpen((v) => !v)}
            aria-expanded={toolsOpen}
            aria-controls="reader-tools"
            className={cn(CONTROL, toolsOpen ? CONTROL_ON : CONTROL_IDLE, "ms-auto px-3 text-small md:hidden")}
          >
            {t("mushaf.more")}
          </button>
        </div>

        <div id="reader-tools" className={cn("flex-wrap items-center gap-2 md:flex", toolsOpen ? "flex" : "hidden")}>
          <select
            value={currentSurah}
            onChange={(e) => {
              const n = Number(e.target.value);
              if (n !== currentSurah) router.push(`/mushaf/page/${pageForSurah(n)}`);
            }}
            className={SELECT}
            aria-label={t("mushaf.surahIndex")}
          >
            {surahs.map((s) => (
              <option key={s.number} value={s.number}>
                {num(s.number)}. {isAr ? s.nameArabic : s.nameSimple}
              </option>
            ))}
          </select>

          <select
            value={currentJuz}
            onChange={(e) => {
              const j = Number(e.target.value);
              if (j !== currentJuz) router.push(`/mushaf/page/${pageForJuz(j)}`);
            }}
            className={SELECT}
            aria-label={t("mushaf.juzIndex")}
          >
            {Array.from({ length: TOTAL_JUZ }, (_, i) => i + 1).map((j) => (
              <option key={j} value={j}>
                {t("mushaf.juz")} {num(j)}
              </option>
            ))}
          </select>

          <select
            value={drill}
            onChange={(e) => setDrill(e.target.value)}
            className={SELECT}
            aria-label={t("mushaf.drill")}
            title={t("mushaf.drill")}
          >
            <option value="">{t("mushaf.drillOff")}</option>
            {DRILL_CLASSES.map((c) => {
              const info = getColorForClass(c);
              return (
                <option key={c} value={c}>
                  {info ? (isAr ? info.nameAr : info.nameEn) : c}
                </option>
              );
            })}
          </select>

          <ToolToggle
            on={memorizationMode}
            onToggle={() => setMemorizationMode((v) => !v)}
            disabled={recallDisabled}
            icon={<EyeIcon closed={memorizationMode} />}
            label={t("mushaf.recall")}
            action={recallDisabled ? t("mushaf.recallEmpty") : t(memorizationMode ? "mushaf.memorizeOff" : "mushaf.memorizeOn")}
            hint={recallDisabled ? t("mushaf.recallEmpty") : t("mushaf.recallHint")}
          />
          <ToolToggle
            on={coverPageMode}
            onToggle={() => setCoverPageMode((v) => !v)}
            icon={<CoverPageIcon />}
            label={t("mushaf.coverPage")}
            action={t(coverPageMode ? "mushaf.coverPageOff" : "mushaf.coverPageOn")}
            hint={t("mushaf.coverPageHint")}
          />
          <ToolToggle
            on={focusMode}
            onToggle={() => setFocusMode((v) => !v)}
            icon={<FocusIcon />}
            label={t("mushaf.focusMode")}
            action={t(focusMode ? "mushaf.focusModeOff" : "mushaf.focusModeOn")}
            hint={t("mushaf.focusModeHint")}
          />
          <ToolToggle
            on={followAlong}
            onToggle={() => setFollowAlong((v) => !v)}
            icon={<FollowAlongIcon />}
            label={t("mushaf.followAlong")}
            action={t(followAlong ? "mushaf.followAlongOff" : "mushaf.followAlongOn")}
            hint={t("mushaf.followAlongHint")}
          />

          <button
            type="button"
            onClick={toggleBookmark}
            className={cn(CONTROL, isBookmarked ? CONTROL_ON : CONTROL_IDLE)}
            aria-label={isBookmarked ? t("mushaf.bookmarkRemove") : t("mushaf.bookmarkAdd")}
            aria-pressed={isBookmarked}
          >
            <BookmarkIcon filled={isBookmarked} />
          </button>

          <button type="button" onClick={() => setPaletteOpen(true)} className={cn(CONTROL, CONTROL_IDLE)}>
            <SearchIcon />
            <span>{t("mushaf.quickJump")}</span>
            <kbd className="hidden md:inline font-mono">⌘K</kbd>
          </button>

          <ToolToggle
            on={legendOpen}
            onToggle={() => setLegendOpen((v) => !v)}
            icon={<PaletteIcon />}
            label={t("mushaf.legend")}
            action={t("mushaf.legend")}
            hint={t("mushaf.legend")}
            controls="mushaf-color-legend"
          />
        </div>
      </div>

      {playerError && !selectedVerse && <ErrorLine error={playerError} />}
      <MushafResumeBar />

      <p className="text-center text-micro text-text-muted">{t("mushaf.tapHint")}</p>

      {/* The names behind the colours, for anyone who can't hover a letter. */}
      {legendOpen && (
        <div id="mushaf-color-legend">
          <ColorLegend />
        </div>
      )}

      <VerseSelectionProvider value={selection}>
        <div data-tajweed-drill={drill || undefined} className="min-w-0">
          <MushafPage
            data={data}
            memorizationMode={memorizationMode}
            coverPageMode={coverPageMode}
            revealAsRecited={revealAsRecited}
            focusMode={focusMode}
            followAlong={followAlong}
            targetVerseKey={targetVerseKey}
            onOpenVerse={setSelectedVerse}
          />
        </div>
        <VerseOverlay
          open={!!selectedVerse}
          verseKey={selectedVerse}
          onClose={() => setSelectedVerse(null)}
          data={data}
          surahs={surahs}
          playSingleVerse={playSingleVerse}
          playFromVerse={playFromVerse}
          revealAsRecited={revealAsRecited}
          onToggleRevealAsRecited={() => setRevealAsRecited((v) => !v)}
        />
      </VerseSelectionProvider>

      <nav className="flex items-center justify-between gap-2" aria-label={t("mushaf.turnPage")}>
        {page > 1 && (
          <ButtonLink href={`/mushaf/page/${page - 1}`} variant="outline" size="sm">
            {t("mushaf.pageNumber")} {num(page - 1)}
          </ButtonLink>
        )}
        {page < TOTAL_PAGES && (
          <ButtonLink href={`/mushaf/page/${page + 1}`} variant="outline" size="sm" className="ms-auto">
            {t("mushaf.pageNumber")} {num(page + 1)}
          </ButtonLink>
        )}
      </nav>

      <ReaderPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} surahs={surahs} />
    </div>
  );
}
