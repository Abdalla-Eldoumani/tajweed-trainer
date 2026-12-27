"use client";

import { useEffect, useState } from "react";
import { loadVerse, verseAtHand } from "@/lib/load-verse";
import type { QuotedVerse } from "@/lib/quoted-verses";

interface AVerse {
  verse: QuotedVerse | null;
  failed: boolean;
  again: () => void;
}

/** Any verse by its key, and nothing at all for null. */
export function useVerse(key: string | null): AVerse {
  const [got, setGot] = useState<{ key: string; verse: QuotedVerse | null } | null>(null);
  const [tries, setTries] = useState(0);
  const atHand = key === null ? undefined : verseAtHand(key);

  useEffect(() => {
    if (key === null || atHand) return;
    let alive = true;
    loadVerse(key).then(
      (verse) => alive && setGot({ key, verse }),
      () => alive && setGot({ key, verse: null }),
    );
    return () => {
      alive = false;
    };
  }, [key, atHand, tries]);

  const own = got?.key === key ? got : null;
  return {
    verse: atHand ?? own?.verse ?? null,
    failed: !atHand && own?.verse === null,
    again: () => {
      setGot(null);
      setTries(tries + 1);
    },
  };
}
