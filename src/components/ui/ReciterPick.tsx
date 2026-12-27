"use client";

import { useTranslation } from "@/lib/i18n";
import { getRecitation, RECITATIONS, reciterName, styleGroup } from "@/lib/reciters";
import type { ReciterId } from "@/lib/types";

const GROUPS = [
  { label: "settings.reciterStyleMurattal", list: RECITATIONS.filter((r) => styleGroup(r) === "murattal") },
  { label: "settings.reciterStyleMujawwad", list: RECITATIONS.filter((r) => styleGroup(r) === "mujawwad") },
];

interface ReciterPickProps {
  value: ReciterId;
  onChange: (id: ReciterId) => void;
  label: string;
  /** A choice before all of them, whose value is "". */
  first?: string;
}

/** A reciter, chosen inside a sentence. */
export function ReciterPick({ value, onChange, label, first }: ReciterPickProps) {
  const { t, isAr } = useTranslation();
  return (
    <select className="pick" aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
      {first && <option value="">{first}</option>}
      {value !== "" && !getRecitation(value) && <option value={value}>{value}</option>}
      {GROUPS.map((group) => (
        <optgroup key={group.label} label={t(group.label)}>
          {group.list.map((r) => (
            <option key={r.id} value={r.id}>
              {reciterName(r, isAr)}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
