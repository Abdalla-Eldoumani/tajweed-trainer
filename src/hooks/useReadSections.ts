"use client";

import { useEffect, useState } from "react";
import { getReadSections, markSectionRead } from "@/lib/storage";

// Long enough that scrolling past doesn't count.
const READ_AFTER_MS = 2000;

/**
 * Which parts of a lesson have been read, and which one is on the screen now. A part counts as read once it
 * has filled a good piece of the window, or been wholly in it, for a while. `ids` is a list with spaces, so
 * it stays the same between renders.
 */
export function useReadSections(moduleId: string, ids: string) {
  const [readSet, setReadSet] = useState<ReadonlySet<string>>(new Set());
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => setReadSet(new Set(getReadSections(moduleId))), [moduleId]);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const parts = ids.split(" ").flatMap((id) => document.getElementById(id) ?? []);
    const timers = new Map<string, ReturnType<typeof setTimeout>>();

    const reading = new IntersectionObserver(
      (entries) => {
        for (const { target, intersectionRect, intersectionRatio } of entries) {
          const enough = intersectionRect.height >= window.innerHeight * 0.4 || intersectionRatio >= 0.95;
          if (!enough) {
            clearTimeout(timers.get(target.id));
            timers.delete(target.id);
          } else if (!timers.has(target.id)) {
            const id = target.id;
            timers.set(
              id,
              setTimeout(() => {
                markSectionRead(moduleId, id);
                setReadSet((read) => (read.has(id) ? read : new Set(read).add(id)));
              }, READ_AFTER_MS),
            );
          }
        }
      },
      { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
    );
    // The last part that has started above the upper third of the window.
    const place = new IntersectionObserver(
      () => setCurrent(parts.findLast((part) => part.getBoundingClientRect().top < window.innerHeight / 3)?.id ?? null),
      { rootMargin: "0px 0px -67% 0px" },
    );
    for (const part of parts) {
      reading.observe(part);
      place.observe(part);
    }
    return () => {
      reading.disconnect();
      place.disconnect();
      timers.forEach((timer) => clearTimeout(timer));
    };
  }, [moduleId, ids]);

  return { readSet, current };
}
