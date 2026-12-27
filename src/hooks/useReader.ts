"use client";

import { create } from "zustand";

/** How the mushaf is being read. Kept outside the page, so it's the same after turning one. */
interface ReaderState {
  /** Light up the word being recited. */
  follow: boolean;
  /** Cover the verses that are known by heart. */
  coverKnown: boolean;
  coverPage: boolean;
  /** Cover the verse being recited and uncover it word by word. */
  uncover: boolean;
  /** Fade every verse but the one being recited, or the one that's open. */
  fade: boolean;
  /** Show one rule and print the rest in black: an ink, or a rule's id. Empty for all of them. */
  only: string;
}

interface ReaderStore extends ReaderState {
  set: (changes: Partial<ReaderState>) => void;
}

export const useReader = create<ReaderStore>((set) => ({
  follow: true,
  coverKnown: false,
  coverPage: false,
  uncover: false,
  fade: false,
  only: "",
  set,
}));
