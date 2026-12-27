"use client";

import { create } from "zustand";

interface VerseList {
  /** Verses as "2:255", in the order they were picked. */
  list: string[];
  toggle: (verseKey: string) => void;
  clear: () => void;
}

/** Verses picked by hand to play together. They last until the tab is closed. */
export const useVerseList = create<VerseList>((set) => ({
  list: [],
  toggle: (key) => set(({ list }) => ({ list: list.includes(key) ? list.filter((own) => own !== key) : [...list, key] })),
  clear: () => set({ list: [] }),
}));
