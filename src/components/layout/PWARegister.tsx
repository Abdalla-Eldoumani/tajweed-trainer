"use client";

import { useEffect } from "react";

// Only in a production build. A saved copy of an old page would fight the dev server.
export function PWARegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    const onLoad = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    };

    if (document.readyState === "complete") {
      onLoad();
    } else {
      window.addEventListener("load", onLoad, { once: true });
      return () => window.removeEventListener("load", onLoad);
    }
  }, []);

  // Ask the browser not to throw out bookmarks and progress when the disk fills up.
  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.storage || typeof navigator.storage.persist !== "function") {
      return;
    }
    navigator.storage.persist().catch(() => {});
  }, []);

  return null;
}
