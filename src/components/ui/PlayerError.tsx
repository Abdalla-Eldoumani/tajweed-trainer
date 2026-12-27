"use client";

import Link from "next/link";
import { usePlayer } from "@/hooks/usePlayer";
import { useTranslation } from "@/lib/i18n";

/** What went wrong with the sound, and the two things to do about it. */
export function PlayerError({ error }: { error: string }) {
  const { t } = useTranslation();
  return (
    <p role="alert">
      {t(error)}{" "}
      <button type="button" className="link" onClick={() => usePlayer.getState().resume()}>
        {t("player.tryAgain")}
      </button>
      {", "}
      <Link href="/settings" className="link">
        {t("audio.changeReciter")}
      </Link>
    </p>
  );
}
