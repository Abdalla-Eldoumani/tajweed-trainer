"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(max-width: 639px)";

const subscribe = (changed: () => void) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};

/** True on a phone. False while the page is still the server's. */
export const useSmall = () =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
