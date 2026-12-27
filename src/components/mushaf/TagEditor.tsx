"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { useTags } from "@/hooks/useTags";
import { useTranslation } from "@/lib/i18n";

// The same number as MAX_TAG_LENGTH in src/lib/storage.ts.
const LONGEST = 40;

/** The reader's own words for a verse, to find it again in the bookmarks. */
export function TagEditor({ verseKey }: { verseKey: string }) {
  const { t, isAr } = useTranslation();
  const { getTags, setTags, mounted } = useTags();
  const [draft, setDraft] = useState("");
  if (!mounted) return null;

  const tags = getTags(verseKey);
  const add = (event: FormEvent) => {
    event.preventDefault();
    const next = draft.trim();
    setDraft("");
    if (next && !tags.some((tag) => tag.toLowerCase() === next.toLowerCase())) setTags(verseKey, [...tags, next]);
  };

  return (
    <div>
      <p>
        <span className="font-bold">{t("tags.title")}</span>
        {tags.length > 0 && ": "}
        {tags.map((tag, i) => (
          <span key={tag}>
            {i > 0 && (isAr ? "، " : ", ")}
            <button
              type="button"
              className="link"
              onClick={() => setTags(verseKey, tags.filter((own) => own !== tag))}
              aria-label={t("tags.remove").replace("{tag}", tag)}
              title={t("tags.remove").replace("{tag}", tag)}
            >
              <bdi>{tag}</bdi>
            </button>
          </span>
        ))}
      </p>
      <form onSubmit={add} className="mt-1 flex gap-3">
        <input
          type="text"
          className="field min-w-0 flex-1"
          dir="auto"
          maxLength={LONGEST}
          value={draft}
          placeholder={t("tags.placeholder")}
          aria-label={t("tags.placeholder")}
          onChange={(event) => setDraft(event.target.value)}
        />
        <Button type="submit" variant="outline" disabled={draft.trim() === ""}>
          {t("tags.add")}
        </Button>
      </form>
    </div>
  );
}
