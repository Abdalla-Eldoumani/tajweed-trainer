"use client";

import { useEffect, useRef, useState } from "react";
import { useVerseNotes } from "@/hooks/useVerseNotes";
import { useTranslation } from "@/lib/i18n";
import { toArabicIndic } from "@/lib/utils";

// The same number as MAX_VERSE_NOTE_LENGTH in src/lib/storage.ts, which cuts a longer one.
const LONGEST = 1000;

/** The reader's own note on a verse. It saves itself a moment after the last letter, and stays on the device. */
export function VerseNotes({ verseKey }: { verseKey: string }) {
  const { t, isAr } = useTranslation();
  const { getNote, setNote, mounted } = useVerseNotes();
  const stored = getNote(verseKey);
  const [draft, setDraft] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const waiting = useRef<{ timer: ReturnType<typeof setTimeout>; text: string } | null>(null);

  const save = () => {
    if (!waiting.current) return;
    clearTimeout(waiting.current.timer);
    setNote(verseKey, waiting.current.text);
    waiting.current = null;
    setSaved(true);
  };
  // Closing the verse in the middle of a word still keeps it.
  const last = useRef(save);
  useEffect(() => {
    last.current = save;
  });
  useEffect(() => () => last.current(), []);

  if (!mounted) return null;
  const text = draft ?? stored;
  const left = LONGEST - text.length;

  const type = (next: string) => {
    setDraft(next);
    setSaved(false);
    if (waiting.current) clearTimeout(waiting.current.timer);
    waiting.current = { text: next, timer: setTimeout(() => last.current(), 600) };
  };

  return (
    <label className="block">
      <span className="font-bold">{t("notes.title")}</span>
      <textarea
        className="field mt-1 min-h-24 resize-y"
        rows={3}
        dir={text ? "auto" : undefined}
        maxLength={LONGEST}
        placeholder={t("notes.placeholder")}
        value={text}
        onChange={(event) => type(event.target.value)}
        onBlur={save}
      />
      <span className="block text-small text-soft" role="status">
        {saved ? t("notes.saved") : left <= 100 ? t("notes.charsLeft").replace("{n}", isAr ? toArabicIndic(left) : String(left)) : ""}
      </span>
    </label>
  );
}
