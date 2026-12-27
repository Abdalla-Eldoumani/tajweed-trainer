"use client";

import { useEffect, useState, type RefObject } from "react";

/** True once an element is within a screen or so of the window. A lesson has twenty fonts, and nobody needs them all at once. */
export function useNear(root: RefObject<HTMLElement | null>): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!root.current || typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: "900px 0px" },
    );
    observer.observe(root.current);
    return () => observer.disconnect();
  }, [root]);
  return near;
}
