"use client";

import { useCallback, useEffect, useRef, type PointerEvent, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "@/lib/i18n";
import { TOTAL_MUSHAF_PAGES } from "@/lib/navigation";
import { prefersReducedMotion } from "@/lib/reduced-motion";

const FAR_ENOUGH = 64;

/** Turning the page with the arrow keys or a finger. */
export function useTurning(page: number) {
  const router = useRouter();
  const { isAr } = useTranslation();
  const turn = useCallback(
    (to: number) => {
      const next = Math.min(TOTAL_MUSHAF_PAGES, Math.max(1, to));
      if (next !== page) router.push(`/mushaf/page/${next}`);
    },
    [page, router],
  );

  // The arrow that points the way the buttons do: left is forward in Arabic.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      // Alt+Left is the browser's Back, and in a panel the arrows belong to its controls.
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.target instanceof Element && event.target.closest("input, select, textarea, dialog, [role=dialog]")) return;
      turn(page + ((event.key === "ArrowRight") !== isAr ? 1 : -1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [page, isAr, turn]);

  // The mushaf opens from the right in every language, so the next page comes in from the left.
  const finger = useRef<{ x: number; y: number; dx: number } | null>(null);
  const swiped = useRef(false);
  const slide = (el: HTMLElement, dx: number) => {
    el.style.transform = dx && !prefersReducedMotion() ? `translateX(${dx * 0.35}px)` : "";
  };
  const swipe = {
    style: { touchAction: "pan-y pinch-zoom" } as const,
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      swiped.current = false;
      finger.current = event.pointerType === "mouse" ? null : { x: event.clientX, y: event.clientY, dx: 0 };
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const from = finger.current;
      if (!from) return;
      const dx = event.clientX - from.x;
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(event.clientY - from.y) * 1.5) return;
      from.dx = dx;
      swiped.current = true;
      slide(event.currentTarget, dx);
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      const dx = finger.current?.dx ?? 0;
      finger.current = null;
      slide(event.currentTarget, 0);
      if (Math.abs(dx) > FAR_ENOUGH) turn(page + (dx > 0 ? 1 : -1));
    },
    onPointerCancel: (event: PointerEvent<HTMLElement>) => {
      finger.current = null;
      slide(event.currentTarget, 0);
    },
    // Lifting the finger is also a press on the word under it.
    onClickCapture: (event: MouseEvent<HTMLElement>) => {
      if (swiped.current) event.stopPropagation();
      swiped.current = false;
    },
  };
  return swipe;
}
