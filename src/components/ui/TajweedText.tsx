"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useSettings } from "@/hooks/useSettings";
import { sanitizeTajweedHtml } from "@/lib/sanitize";
import { verseMarkup } from "@/lib/verse-words";
import { getColorForClass } from "@/lib/tajweed-colors";
import {
  TajweedRulePopover,
  type RulePopoverTarget,
} from "./TajweedRulePopover";

interface TajweedTextProps {
  tajweedHtml: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  loading?: boolean;
  /** Positions of the first and last word to mark, from locateWords(). */
  mark?: { first: number; last: number } | null;
  /** Hovering or holding a coloured letter names its rule. A tap still goes to whatever holds the text. */
  explainRules?: boolean;
}

const FONT_SIZE_MAP: Record<string, "sm" | "md" | "lg" | "xl"> = {
  normal: "md",
  large: "lg",
  xlarge: "xl",
};

export function TajweedText({ tajweedHtml, size, className, loading = false, mark, explainRules = false }: TajweedTextProps) {
  const { settings } = useSettings();
  const resolvedSize = size ?? FONT_SIZE_MAP[settings.fontSize] ?? "md";
  const [ruleTarget, setRuleTarget] = useState<RulePopoverTarget | null>(null);
  const first = mark?.first;
  const last = mark?.last;
  const safeHtml = useMemo(
    () =>
      verseMarkup(sanitizeTajweedHtml(tajweedHtml), first !== undefined && last !== undefined ? { first, last } : null),
    [tajweedHtml, first, last],
  );

  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressStart = useRef<{ x: number; y: number } | null>(null);
  const suppressNextClick = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearOpenTimer = useCallback(() => {
    if (openTimer.current !== null) {
      clearTimeout(openTimer.current);
      openTimer.current = null;
    }
  }, []);

  const cancelClose = useCallback(() => {
    if (closeTimer.current !== null) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);

  // Long enough for the pointer to cross from the letter to the card.
  const CLOSE_DELAY_MS = 160;
  const scheduleClose = useCallback(() => {
    cancelClose();
    closeTimer.current = setTimeout(() => {
      closeTimer.current = null;
      setRuleTarget(null);
    }, CLOSE_DELAY_MS);
  }, [cancelClose]);

  const openForEvent = useCallback(
    (target: EventTarget | null, autoFocus: boolean) => {
      const tag = (target as HTMLElement | null)?.closest("tajweed");
      if (!tag) return;
      const cssClass = tag.getAttribute("class")?.trim() ?? "";
      if (!cssClass || !getColorForClass(cssClass)) return;
      const rect = tag.getBoundingClientRect();
      cancelClose();
      setRuleTarget({
        cssClass,
        rect: { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right },
        autoFocus,
      });
    },
    [cancelClose],
  );

  // Stops the card from flashing up as the pointer sweeps past.
  const HOVER_DELAY_MS = 140;
  const onPointerEnter = useCallback(
    (e: React.PointerEvent<HTMLSpanElement>) => {
      if (e.pointerType === "touch") return;
      const target = e.target;
      cancelClose();
      clearOpenTimer();
      openTimer.current = setTimeout(() => openForEvent(target, false), HOVER_DELAY_MS);
    },
    [cancelClose, clearOpenTimer, openForEvent],
  );

  const LONG_PRESS_MS = 500;
  const MOVE_CANCEL_PX = 10;
  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLSpanElement>) => {
      if (e.pointerType === "touch") {
        const start = longPressStart.current;
        if (
          start &&
          (Math.abs(e.clientX - start.x) > MOVE_CANCEL_PX ||
            Math.abs(e.clientY - start.y) > MOVE_CANCEL_PX)
        ) {
          clearOpenTimer();
          longPressStart.current = null;
        }
        return;
      }
      const target = e.target;
      cancelClose();
      clearOpenTimer();
      openTimer.current = setTimeout(() => openForEvent(target, false), HOVER_DELAY_MS);
    },
    [cancelClose, clearOpenTimer, openForEvent],
  );

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLSpanElement>) => {
      // A hold the system cancelled leaves this set, and it would eat the next tap.
      suppressNextClick.current = false;
      if (e.pointerType !== "touch") return;
      const target = e.target;
      longPressStart.current = { x: e.clientX, y: e.clientY };
      clearOpenTimer();
      openTimer.current = setTimeout(() => {
        suppressNextClick.current = true;
        openForEvent(target, true);
      }, LONG_PRESS_MS);
    },
    [clearOpenTimer, openForEvent],
  );

  const endGesture = useCallback(() => {
    clearOpenTimer();
    longPressStart.current = null;
  }, [clearOpenTimer]);

  const onPointerLeaveText = useCallback(
    (e: React.PointerEvent<HTMLSpanElement>) => {
      endGesture();
      if (e.pointerType !== "touch") scheduleClose();
    },
    [endGesture, scheduleClose],
  );

  // The click that ends a long press would open the verse as well.
  const onClickCapture = useCallback((e: React.MouseEvent<HTMLSpanElement>) => {
    if (suppressNextClick.current) {
      suppressNextClick.current = false;
      e.stopPropagation();
    }
  }, []);

  useEffect(
    () => () => {
      clearOpenTimer();
      cancelClose();
    },
    [clearOpenTimer, cancelClose],
  );

  const sizeClasses = cn(
    "font-quran leading-[2] tajweed-text",
    {
      "text-arabic-sm": resolvedSize === "sm",
      "text-arabic-md": resolvedSize === "md",
      "text-arabic-lg": resolvedSize === "lg",
      "text-arabic-xl": resolvedSize === "xl",
    },
    className
  );

  if (loading) {
    return (
      <span className={cn(sizeClasses, "inline-block")}>
        <span className="inline-block h-6 w-48 bg-bg-subtle dark:bg-bg-subtle-dark rounded animate-pulse motion-reduce:animate-none" />
      </span>
    );
  }

  if (!tajweedHtml) {
    return (
      <span className={cn(sizeClasses, "text-text-muted text-sm")}>
        Unable to load tajweed text
      </span>
    );
  }

  if (!explainRules) {
    return (
      <span
        dir="rtl"
        lang="ar"
        className={sizeClasses}
        dangerouslySetInnerHTML={{ __html: safeHtml }}
      />
    );
  }

  return (
    <span style={{ display: "contents" }}>
      <span
        dir="rtl"
        lang="ar"
        className={sizeClasses}
        onPointerEnter={onPointerEnter}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeaveText}
        onPointerDown={onPointerDown}
        onPointerUp={endGesture}
        onPointerCancel={endGesture}
        onClickCapture={onClickCapture}
        dangerouslySetInnerHTML={{ __html: safeHtml }}
      />
      <TajweedRulePopover
        target={ruleTarget}
        onClose={() => setRuleTarget(null)}
        onPointerEnter={cancelClose}
        onPointerLeave={() => setRuleTarget(null)}
      />
    </span>
  );
}
