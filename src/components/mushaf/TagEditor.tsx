"use client";

import { Fragment, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { CloseIcon } from "@/components/ui/icons";
import { useTags } from "@/hooks/useTags";
import { useTranslation } from "@/lib/i18n";

// The same number as MAX_TAG_LENGTH in src/lib/storage.ts.
const LONGEST = 40;

interface TagEditorProps {
  verseKey: string;
  /** Pressing a tag, where there's a list of verses to find it in. */
  onPick?: (tag: string) => void;
}

/** The reader's own words for a verse, to find it again in the bookmarks. */
export function TagEditor({ verseKey, onPick }: TagEditorProps) {
  const { t, isAr } = useTranslation();
  const { getTags, setTags, mounted } = useTags();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  if (!mounted) return null;

  const tags = getTags(verseKey);
  const add = (event: FormEvent) => {
    event.preventDefault();
    const next = draft.trim();
    setDraft("");
    if (next && !tags.some((tag) => tag.toLowerCase() === next.toLowerCase())) setTags(verseKey, [...tags, next]);
  };

  if (!open) {
    return (
      <p className="flex flex-wrap items-center gap-x-4">
        {tags.length > 0 && (
          <span>
            {t("tags.title")}:{" "}
            {tags.map((tag, i) => (
              <Fragment key={tag}>
                {i > 0 && (isAr ? "، " : ", ")}
                {onPick ? (
                  <button type="button" className="link" onClick={() => onPick(tag)}>
                    <bdi>{tag}</bdi>
                  </button>
                ) : (
                  <bdi>{tag}</bdi>
                )}
              </Fragment>
            ))}
          </span>
        )}
        <Button variant="ghost" onClick={() => setOpen(true)}>
          {t(tags.length > 0 ? "tags.change" : "tags.add")}
        </Button>
      </p>
    );
  }

  return (
    <form onSubmit={add}>
      {tags.length > 0 && (
        <ul className="flex flex-wrap gap-x-5">
          {tags.map((tag) => (
            <li key={tag}>
              <button
                type="button"
                className="inline-flex min-h-tap items-center gap-2"
                onClick={() => setTags(verseKey, tags.filter((own) => own !== tag))}
                aria-label={t("tags.remove").replace("{tag}", tag)}
              >
                <bdi>{tag}</bdi>
                <span className="text-small">
                  <CloseIcon />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        autoFocus
        type="text"
        className="field"
        dir={draft ? "auto" : undefined}
        maxLength={LONGEST}
        value={draft}
        placeholder={t("tags.placeholder")}
        aria-label={t("tags.placeholder")}
        onChange={(event) => setDraft(event.target.value)}
      />
      <div className="mt-2 flex gap-x-5">
        <Button type="submit" variant="outline" disabled={draft.trim() === ""}>
          {t("tags.addThis")}
        </Button>
        <Button variant="ghost" onClick={() => setOpen(false)}>
          {t("tags.done")}
        </Button>
      </div>
    </form>
  );
}
