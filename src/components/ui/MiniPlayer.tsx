"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePlayer } from "@/hooks/usePlayer";
import { useTranslation } from "@/lib/i18n";
import { formatSpeed, toArabicIndic } from "@/lib/utils";
import { ayahCountForSurah } from "@/lib/navigation";
import { getPlayerPosition, setPlayerPosition, getPlayerMinimized, setPlayerMinimized } from "@/lib/storage";
import {
  clampPlayerPosition,
  reservedBottomFor,
  KEYBOARD_STEP,
  MOBILE_BREAKPOINT,
  type PlayerPosition,
  type PlayerSize,
  type Viewport,
} from "@/lib/player-position";

const SPEEDS = [0.5, 0.75, 1, 1.25] as const;
const REPEAT_OPTIONS = [0, 2, 3, 5] as const;
const SLEEP_MINUTES = [5, 10, 15, 30] as const;

const DOCK_MARGIN = 8;

function fmt(t: number): string {
  if (!Number.isFinite(t) || t < 0) return "0:00";
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function defaultDock(viewport: Viewport, player: PlayerSize): PlayerPosition {
  const reserved = reservedBottomFor(viewport);
  return {
    x: Math.round((viewport.width - player.width) / 2),
    y: Math.round(viewport.height - player.height - reserved - DOCK_MARGIN),
  };
}

const GripIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" />
    <circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" />
    <circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" />
  </svg>
);

const PrevIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M6 5h2v14H6z" />
    <path d="M18 5v14L9 12z" />
  </svg>
);

const NextIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M16 5h2v14h-2z" />
    <path d="M6 5v14l9-7z" />
  </svg>
);

const PlayIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M7 4.5v15l13-7.5z" />
  </svg>
);

const PauseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M7 5h3.5v14H7z" />
    <path d="M13.5 5H17v14h-3.5z" />
  </svg>
);

const LoadingIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
    <circle cx="5" cy="12" r="2" />
    <circle cx="12" cy="12" r="2" />
    <circle cx="19" cy="12" r="2" />
  </svg>
);

const CloseIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const HideIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 10 8 10 8a18.5 18.5 0 0 1-2.16 3.19" />
    <path d="M6.61 6.61A18.5 18.5 0 0 0 2 12s3 8 10 8a9.12 9.12 0 0 0 5.39-1.61" />
    <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
    <line x1="2" y1="2" x2="22" y2="22" />
  </svg>
);

const MinimizeIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

const ExpandIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="6 15 12 9 18 15" />
  </svg>
);

const SlidersIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <line x1="4" y1="21" x2="4" y2="14" /><line x1="4" y1="10" x2="4" y2="3" />
    <line x1="12" y1="21" x2="12" y2="12" /><line x1="12" y1="8" x2="12" y2="3" />
    <line x1="20" y1="21" x2="20" y2="16" /><line x1="20" y1="12" x2="20" y2="3" />
    <line x1="1" y1="14" x2="7" y2="14" /><line x1="9" y1="8" x2="15" y2="8" /><line x1="17" y1="16" x2="23" y2="16" />
  </svg>
);

// The player that stays on screen from page to page while something is queued.
export function MiniPlayer() {
  const { t, isAr } = useTranslation();
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));
  const clock = (seconds: number) => (isAr ? toArabicIndic(fmt(seconds)) : fmt(seconds));
  const [mounted, setMounted] = useState(false);
  const [showStudy, setShowStudy] = useState(false);
  const [minimized, setMinimized] = useState(false);
  // Hides the player while the sound goes on. Not saved, so a reload brings it back with the next
  // play.
  const [dismissed, setDismissed] = useState(false);
  // Under 768 px there's a tab bar, and the player becomes a bar on top of it.
  const [isNarrow, setIsNarrow] = useState(false);
  const [reservedBottom, setReservedBottom] = useState(0);
  useEffect(() => {
    setMounted(true);
    setMinimized(getPlayerMinimized());
  }, []);

  useEffect(() => {
    const recompute = () => {
      const width = window.innerWidth;
      setIsNarrow(width < MOBILE_BREAKPOINT);
      setReservedBottom(reservedBottomFor({ width, height: window.innerHeight }));
    };
    recompute();
    window.addEventListener("resize", recompute);
    window.addEventListener("orientationchange", recompute);
    return () => {
      window.removeEventListener("resize", recompute);
      window.removeEventListener("orientationchange", recompute);
    };
  }, []);

  const toggleMinimized = () => {
    // Outside the updater, because React may run an updater twice.
    const next = !minimized;
    setMinimized(next);
    setPlayerMinimized(next);
  };

  const status = usePlayer((s) => s.status);
  const cur = usePlayer((s) => s.queue[s.index] ?? null);
  // The first verse of the queue. Every new play changes it, and moving to the next verse doesn't.
  const headId = usePlayer((s) => {
    const head = s.queue[0];
    return head ? `${head.surah}:${head.ayah}` : null;
  });
  const surahName = usePlayer((s) => s.surahName);
  const currentTime = usePlayer((s) => s.currentTime);
  const duration = usePlayer((s) => s.duration);
  const speed = usePlayer((s) => s.speed);
  const mode = usePlayer((s) => s.mode);
  const hasNext = usePlayer((s) => s.index < s.queue.length - 1);
  const hasPrev = usePlayer((s) => s.index > 0);
  const queueLen = usePlayer((s) => s.queue.length);
  const repeatOne = usePlayer((s) => s.repeatOne);
  const repeatRange = usePlayer((s) => s.repeatRange);
  const sleepEndOfSurah = usePlayer((s) => s.sleepEndOfSurah);
  const sleepActive = usePlayer((s) => s.sleepDeadline !== null);
  const error = usePlayer((s) => s.error);

  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(7);
  const [count, setCount] = useState(2);
  // The store only holds the time to stop at, not the choice that set it.
  const [sleepSel, setSleepSel] = useState("");

  const visible = mounted && !dismissed && queueLen > 0 && status !== "idle" && cur !== null;
  const playing = status === "playing";

  // Playing something new brings a hidden player back.
  const prevHeadId = useRef<string | null>(headId);
  useEffect(() => {
    if (headId !== null && headId !== prevHeadId.current) {
      setDismissed(false);
    }
    prevHeadId.current = headId;
  }, [headId]);
  const title = cur ? `${surahName ?? `Surah ${cur.surah}`} ${isAr ? toArabicIndic(`${cur.surah}:${cur.ayah}`) : `${cur.surah}:${cur.ayah}`}` : "";
  const canRange = mode === "continuous" && queueLen > 1;
  const maxAyah = Math.max(1, queueLen);

  const onSleepChange = (value: string) => {
    setSleepSel(value);
    if (value === "surah") usePlayer.getState().setSleepEndOfSurah(true);
    else if (value === "") {
      usePlayer.getState().setSleepTimer(null);
      usePlayer.getState().setSleepEndOfSurah(false);
    } else usePlayer.getState().setSleepTimer(Number(value));
  };

  // The card's top left corner, or null until it has been measured.
  const cardRef = useRef<HTMLDivElement | null>(null);
  const studyToggleRef = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<PlayerPosition | null>(null);
  // For the resize listener, which would otherwise see an old position.
  const posRef = useRef<PlayerPosition | null>(null);
  useEffect(() => {
    posRef.current = pos;
  }, [pos]);
  const [dragging, setDragging] = useState(false);
  // Where on the card the drag began, so it doesn't jump under the pointer.
  const grabOffset = useRef({ dx: 0, dy: 0 });

  const measure = useCallback((): PlayerSize => {
    const el = cardRef.current;
    return el
      ? { width: el.offsetWidth, height: el.offsetHeight }
      : { width: 0, height: 0 };
  }, []);

  const viewport = useCallback(
    (): Viewport => ({ width: window.innerWidth, height: window.innerHeight }),
    [],
  );

  // `move` only draws. Saving on every pointer move would redraw everything that reads the
  // progress.
  const move = useCallback(
    (next: PlayerPosition) => {
      const clamped = clampPlayerPosition(next, viewport(), measure());
      posRef.current = clamped;
      setPos(clamped);
    },
    [measure, viewport],
  );

  const commit = useCallback(
    (next: PlayerPosition) => {
      const clamped = clampPlayerPosition(next, viewport(), measure());
      posRef.current = clamped;
      setPos(clamped);
      setPlayerPosition(clamped);
    },
    [measure, viewport],
  );

  // A corner saved on a bigger screen may be off this one.
  useEffect(() => {
    if (!mounted) return;
    const size = measure();
    const vp = viewport();
    const stored = getPlayerPosition();
    const start = stored ?? defaultDock(vp, size);
    setPos(clampPlayerPosition(start, vp, size));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);

  useEffect(() => {
    if (!mounted) return;
    const onResize = () => {
      commit(posRef.current ?? defaultDock(viewport(), measure()));
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
    };
  }, [mounted, commit, measure, viewport]);

  // The small and the full card differ in size, so the corner may need to move.
  useEffect(() => {
    if (!mounted) return;
    const prev = posRef.current;
    if (prev === null) return;
    const clamped = clampPlayerPosition(prev, viewport(), measure());
    if (clamped.x === prev.x && clamped.y === prev.y) return;
    setPos(clamped);
    setPlayerPosition(clamped);
  }, [minimized, mounted, measure, viewport]);

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    const current = pos ?? defaultDock(viewport(), measure());
    grabOffset.current = { dx: e.clientX - current.x, dy: e.clientY - current.y };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging) return;
    move({ x: e.clientX - grabOffset.current.dx, y: e.clientY - grabOffset.current.dy });
  };

  const endDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging) return;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (posRef.current) setPlayerPosition(posRef.current);
  };

  const onHandleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const base = pos ?? defaultDock(viewport(), measure());
    let { x, y } = base;
    switch (e.key) {
      case "ArrowLeft": x -= KEYBOARD_STEP; break;
      case "ArrowRight": x += KEYBOARD_STEP; break;
      case "ArrowUp": y -= KEYBOARD_STEP; break;
      case "ArrowDown": y += KEYBOARD_STEP; break;
      default: return;
    }
    e.preventDefault();
    commit({ x, y });
  };

  if (isNarrow) {
    return (
      <div
        inert={!visible}
        aria-hidden={!visible}
        role="region"
        aria-label={t("player.play")}
        className={`fixed inset-x-0 z-40 flex items-center gap-2 rounded-t-2xl border-t border-[var(--gold-hairline)] bg-bg-card dark:bg-bg-card-dark px-3 pt-2 pb-2 safe-bottom transition-opacity duration-150 motion-reduce:transition-none ${
          visible ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        style={{ bottom: reservedBottom, boxShadow: "0 -8px 32px -16px rgba(16,20,32,0.40)" }}
      >
        <button
          type="button"
          onClick={() => usePlayer.getState().toggle()}
          aria-label={playing ? t("player.pause") : t("player.play")}
          className="shrink-0 p-2 min-w-[44px] min-h-[44px] rounded-lg bg-primary/10 dark:bg-primary-light/20 hover:bg-primary/20 inline-flex items-center justify-center"
        >
          {status === "loading" ? <LoadingIcon /> : playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        <span
          role={error ? "alert" : undefined}
          className={`min-w-0 flex-1 text-xs ${error ? "text-err" : "truncate text-text-muted"}`}
        >
          {error ? t(error) : title}
        </span>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label={t("player.hide")}
          title={t("player.hide")}
          className="shrink-0 p-2 min-w-[44px] min-h-[44px] rounded-lg text-text-muted hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark inline-flex items-center justify-center"
        >
          <HideIcon />
        </button>
        <button
          type="button"
          onClick={() => usePlayer.getState().stop()}
          aria-label={t("player.close")}
          title={t("player.close")}
          className="shrink-0 p-2 min-w-[44px] min-h-[44px] rounded-lg text-text-muted hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark inline-flex items-center justify-center"
        >
          <CloseIcon />
        </button>
      </div>
    );
  }

  return (
    // `inert` keeps the hidden buttons out of the tab order.
    <div inert={!visible} aria-hidden={!visible} className="pointer-events-none fixed inset-0 z-40">
      <div
        ref={cardRef}
        // `left` and not `start`, because the drag is measured from the left in Arabic too.
        className={`pointer-events-auto fixed left-0 top-0 rounded-xl border border-gold-light/30 dark:border-gold-dark/20 bg-bg-card dark:bg-bg-card-dark ${
          minimized ? "w-auto max-w-[260px] px-1.5 py-1" : "w-[calc(100%-1rem)] max-w-4xl px-3 py-2 safe-bottom"
        } ${
          dragging ? "" : "transition-transform duration-150 motion-reduce:transition-none"
        } ${visible ? "opacity-100" : "pointer-events-none opacity-0"}`}
        style={{
          boxShadow: "0 8px 24px -12px rgba(16,20,32,0.30)",
          // Off screen until it has been measured.
          transform: pos ? `translate3d(${pos.x}px, ${pos.y}px, 0)` : "translate3d(-9999px, 0, 0)",
          touchAction: "none",
        }}
        role="region"
        aria-label={t("player.play")}
      >
        {!minimized && error && (
          <div
            role="alert"
            className="mb-2 pb-2 border-b border-gold-light/20 dark:border-gold-dark/15 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs"
          >
            <span className="text-err">{t(error)}</span>
            <Link
              href="/settings"
              className="shrink-0 font-medium text-primary dark:text-primary-light underline underline-offset-2 hover:no-underline"
            >
              {t("audio.changeReciter")}
            </Link>
          </div>
        )}

        {!minimized && showStudy && (
          <div
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setShowStudy(false);
                studyToggleRef.current?.focus();
              }
            }}
            className="mb-2 pb-2 border-b border-gold-light/20 dark:border-gold-dark/15 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs"
          >
            <label className="flex items-center gap-1.5">
              <span className="text-text-muted">{t("player.repeatVerse")}</span>
              <select
                value={REPEAT_OPTIONS.includes(repeatOne as 0 | 2 | 3 | 5) ? repeatOne : 0}
                onChange={(e) => usePlayer.getState().setRepeatOne(Number(e.target.value))}
                aria-label={t("player.repeatVerse")}
                className="rounded-lg border border-gold-light/30 dark:border-gold-dark/20 bg-bg-card dark:bg-bg-card-dark px-1.5 py-1 min-h-[44px]"
              >
                {REPEAT_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n === 0 ? t("player.off") : `${t("player.times")}${num(n)}`}
                  </option>
                ))}
              </select>
            </label>

            {canRange && (
              <div className="flex items-center gap-1.5">
                <span className="text-text-muted">{t("player.loopRange")}</span>
                <input
                  type="number" min={1} max={maxAyah} value={from}
                  onChange={(e) => setFrom(Number(e.target.value))}
                  aria-label={t("player.rangeFrom")}
                  className="w-12 rounded-lg border border-gold-light/30 dark:border-gold-dark/20 bg-bg-card dark:bg-bg-card-dark px-1.5 py-1 min-h-[44px]"
                />
                <span className="text-text-muted">-</span>
                <input
                  type="number" min={1} max={maxAyah} value={to}
                  onChange={(e) => setTo(Number(e.target.value))}
                  aria-label={t("player.rangeTo")}
                  className="w-12 rounded-lg border border-gold-light/30 dark:border-gold-dark/20 bg-bg-card dark:bg-bg-card-dark px-1.5 py-1 min-h-[44px]"
                />
                <select
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                  aria-label={t("player.times")}
                  className="rounded-lg border border-gold-light/30 dark:border-gold-dark/20 bg-bg-card dark:bg-bg-card-dark px-1.5 py-1 min-h-[44px]"
                >
                  {[2, 3, 5, 10].map((n) => (
                    <option key={n} value={n}>{`${t("player.times")}${num(n)}`}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => usePlayer.getState().setRepeatRange(from, to, count)}
                  className={`rounded-lg px-2 py-1 min-h-[32px] ${repeatRange ? "bg-primary text-on-primary dark:bg-gold dark:text-ink" : "bg-primary/10 dark:bg-primary-light/20 text-primary dark:text-primary-light hover:bg-primary/20"}`}
                >
                  {t("player.loopStart")}
                </button>
              </div>
            )}

            <label className="flex items-center gap-1.5">
              <span className="text-text-muted">{t("player.sleep")}</span>
              <select
                value={sleepEndOfSurah ? "surah" : sleepActive ? sleepSel || "" : ""}
                onChange={(e) => onSleepChange(e.target.value)}
                aria-label={t("player.sleep")}
                className="rounded-lg border border-gold-light/30 dark:border-gold-dark/20 bg-bg-card dark:bg-bg-card-dark px-1.5 py-1 min-h-[44px]"
              >
                <option value="">{t("player.off")}</option>
                {SLEEP_MINUTES.map((m) => (
                  <option key={m} value={m}>{`${num(m)} ${t("player.min")}`}</option>
                ))}
                <option value="surah">{t("player.sleepEndOfSurah")}</option>
              </select>
            </label>
          </div>
        )}

        {minimized ? (
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onKeyDown={onHandleKeyDown}
              aria-label={t("player.dragHandle")}
              title={t("player.dragHandle")}
              className="touch-none cursor-grab active:cursor-grabbing p-2 min-w-[44px] min-h-[44px] rounded-lg text-text-muted hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
            >
              <GripIcon />
            </button>
            <button
              type="button"
              onClick={() => usePlayer.getState().toggle()}
              aria-label={playing ? t("player.pause") : t("player.play")}
              className="p-2 min-w-[44px] min-h-[44px] rounded-lg bg-primary/10 dark:bg-primary-light/20 hover:bg-primary/20 inline-flex items-center justify-center"
            >
              {status === "loading" ? <LoadingIcon /> : playing ? <PauseIcon /> : <PlayIcon />}
            </button>
            <span
              className={`max-w-[120px] truncate text-xs px-1 ${error ? "text-err" : "text-text-muted"}`}
            >
              {title}
            </span>
            <button
              type="button"
              onClick={toggleMinimized}
              aria-label={t("player.expand")}
              title={t("player.expand")}
              className="p-2 min-w-[44px] min-h-[44px] rounded-lg text-text-muted hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark inline-flex items-center justify-center"
            >
              <ExpandIcon />
            </button>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label={t("player.hide")}
              title={t("player.hide")}
              className="p-2 min-w-[44px] min-h-[44px] rounded-lg text-text-muted hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark inline-flex items-center justify-center"
            >
              <HideIcon />
            </button>
          </div>
        ) : (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onKeyDown={onHandleKeyDown}
            aria-label={t("player.dragHandle")}
            title={t("player.dragHandle")}
            className="touch-none cursor-grab active:cursor-grabbing p-2 min-w-[44px] min-h-[44px] rounded-lg text-text-muted hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
          >
            <GripIcon />
          </button>
          <button
            type="button"
            onClick={() => usePlayer.getState().prev()}
            disabled={!hasPrev}
            aria-label={t("player.previous")}
            className="p-2 min-w-[44px] min-h-[44px] rounded-lg disabled:opacity-40 hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark inline-flex items-center justify-center"
          >
            <PrevIcon />
          </button>
          <button
            type="button"
            onClick={() => usePlayer.getState().toggle()}
            aria-label={playing ? t("player.pause") : t("player.play")}
            className="p-2 min-w-[44px] min-h-[44px] rounded-lg bg-primary/10 dark:bg-primary-light/20 hover:bg-primary/20 inline-flex items-center justify-center"
          >
            {status === "loading" ? <LoadingIcon /> : playing ? <PauseIcon /> : <PlayIcon />}
          </button>
          <button
            type="button"
            onClick={() => usePlayer.getState().next()}
            disabled={!hasNext}
            aria-label={t("player.next")}
            className="p-2 min-w-[44px] min-h-[44px] rounded-lg disabled:opacity-40 hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark inline-flex items-center justify-center"
          >
            <NextIcon />
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 text-xs text-text-muted">
              <span className="truncate">
                {title}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (!cur) return;
                  if (mode === "continuous") usePlayer.getState().setMode("single");
                  else usePlayer.getState().setMode("continuous", ayahCountForSurah(cur.surah));
                }}
                aria-label={mode === "continuous" ? t("player.modeToSingle") : t("player.modeToContinuous")}
                title={mode === "continuous" ? t("player.modeToSingle") : t("player.modeToContinuous")}
                className="shrink-0 text-micro uppercase tracking-wide rounded px-1.5 py-0.5 min-h-[44px] min-w-[44px] text-primary dark:text-primary-light hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark"
              >
                {mode === "continuous" ? t("player.modeContinuous") : t("player.modeSingle")}
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={Number.isFinite(duration) && duration > 0 ? duration : 0}
              step={0.1}
              // The length is 0 until the file loads.
              value={Number.isFinite(duration) && duration > 0 ? Math.min(currentTime, duration) : 0}
              onChange={(e) => usePlayer.getState().seek(Number(e.target.value))}
              aria-label={t("player.seek")}
              className="w-full h-11 accent-primary dark:accent-gold"
            />
            <div className="flex items-center justify-between text-micro text-text-muted tabular-nums">
              <span>{clock(currentTime)}</span>
              <span>{clock(duration)}</span>
            </div>
          </div>

          <button
            ref={studyToggleRef}
            type="button"
            onClick={() => setShowStudy((v) => !v)}
            aria-label={t("player.studyOptions")}
            aria-expanded={showStudy}
            title={t("player.studyOptions")}
            className={`p-2 min-w-[44px] min-h-[44px] rounded-lg ${
              showStudy || repeatOne > 0 || repeatRange || sleepEndOfSurah || sleepActive
                ? "text-primary dark:text-primary-light bg-primary/10 dark:bg-primary-light/20"
                : "text-text-muted hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark"
            }`}
          >
            <SlidersIcon />
          </button>
          <select
            value={speed}
            onChange={(e) => usePlayer.getState().setSpeed(Number(e.target.value))}
            aria-label={t("player.speed")}
            className="text-xs rounded-lg border border-gold-light/30 dark:border-gold-dark/20 bg-bg-card dark:bg-bg-card-dark px-1.5 py-1 min-h-[44px]"
          >
            {SPEEDS.map((sp) => (
              <option key={sp} value={sp}>
                {formatSpeed(sp, isAr)}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={toggleMinimized}
            aria-label={t("player.minimize")}
            title={t("player.minimize")}
            className="p-2 min-w-[44px] min-h-[44px] rounded-lg text-text-muted hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark inline-flex items-center justify-center"
          >
            <MinimizeIcon />
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label={t("player.hide")}
            title={t("player.hide")}
            className="p-2 min-w-[44px] min-h-[44px] rounded-lg text-text-muted hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark inline-flex items-center justify-center"
          >
            <HideIcon />
          </button>
          <button
            type="button"
            onClick={() => usePlayer.getState().stop()}
            aria-label={t("player.close")}
            title={t("player.close")}
            className="p-2 min-w-[44px] min-h-[44px] rounded-lg text-text-muted hover:bg-bg-subtle dark:hover:bg-bg-subtle-dark inline-flex items-center justify-center"
          >
            <CloseIcon />
          </button>
        </div>
        )}
      </div>
    </div>
  );
}
