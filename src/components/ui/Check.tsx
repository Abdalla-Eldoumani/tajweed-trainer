import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface CheckProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  /** A second line under it. */
  hint?: string;
  disabled?: boolean;
  className?: string;
}

/** A box to tick, with its words beside it. */
export function Check({ checked, onChange, children, hint, disabled, className }: CheckProps) {
  return (
    <label className={cn("flex min-h-tap items-start gap-3 py-[0.45rem]", disabled ? "text-soft" : "cursor-pointer", className)}>
      <input
        type="checkbox"
        className="check mt-[0.34rem]"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>
        {children}
        {hint && <span className="block text-small text-soft">{hint}</span>}
      </span>
    </label>
  );
}
