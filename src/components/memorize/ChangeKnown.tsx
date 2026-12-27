"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Pick, Sentence } from "@/components/ui/Sentence";
import { useMemorization } from "@/hooks/useMemorization";
import { useCount } from "@/lib/count";
import { useTranslation } from "@/lib/i18n";
import { useParts } from "./useParts";

/** Adds verses to the ones somebody knows, or takes them away: a surah, a juz, or some verses of a surah. */
export function ChangeKnown() {
  const { t } = useTranslation();
  const count = useCount();
  const { memorized, setMany } = useMemorization();
  const [verb, setVerb] = useState<"add" | "remove">("add");
  const { scope, verses, parts } = useParts();
  const [done, setDone] = useState<{ verb: "add" | "remove"; keys: string[] } | null>(null);

  // Only the ones that change, so that an undo doesn't touch the others.
  const changes = useMemo(() => verses.filter((key) => memorized.has(key) === (verb === "remove")), [verses, memorized, verb]);

  const change = () => {
    setMany(changes, verb === "add");
    setDone({ verb, keys: changes });
  };
  const says = (key: string, n: number) => t(`heart.${key}`).replace("{verses}", count("verse", n, true));

  return (
    <div>
      <p>
        <Sentence
          text={t(`heart.iKnow.${scope}`)}
          parts={{
            ...parts,
            verb: <Pick label={t("heart.verb")} value={verb} options={(["add", "remove"] as const).map((value) => ({ value, label: t(`heart.verb.${value}`) }))} onChange={setVerb} />,
          }}
        />
      </p>
      <p className="mt-2 text-soft" aria-live="polite">
        {changes.length > 0 ? says(verb === "add" ? "adds" : "removes", changes.length) : t(verb === "add" ? "heart.addsNone" : "heart.removesNone")}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
        <Button onClick={change} disabled={changes.length === 0}>
          {t(verb === "add" ? "heart.addThem" : "heart.removeThem")}
        </Button>
        {done && (
          <p role="status">
            {says(done.verb === "add" ? "added" : "removed", done.keys.length)}{" "}
            <Button
              variant="ghost"
              onClick={() => {
                setMany(done.keys, done.verb === "remove");
                setDone(null);
              }}
            >
              {t("heart.undo")}
            </Button>
          </p>
        )}
      </div>
    </div>
  );
}
