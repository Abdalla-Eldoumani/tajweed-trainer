"use client";

import { useTranslation } from "@/lib/i18n";
import { getRecitation, reciterName } from "@/lib/reciters";
import type { ReciterId } from "@/lib/types";

interface StandInProps {
  /** Who was chosen, and who reads instead. */
  reciter: ReciterId;
  voice: ReciterId;
  className?: string;
}

/** Says that somebody else reads a verse, and why. */
export function StandIn({ reciter, voice, className }: StandInProps) {
  const { t, isAr } = useTranslation();
  const name = (id: ReciterId) => reciterName(getRecitation(id)!, isAr);
  return (
    <p role="status" className={className}>
      {t("player.standIn").replace("{reciter}", name(reciter)).replace("{voice}", name(voice))}
    </p>
  );
}
