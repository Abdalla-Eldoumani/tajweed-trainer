import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A sentence with controls in it: "Play verse {from} to {to}". The order is the language's own. */
export function Sentence({ text, parts }: { text: string; parts: Record<string, ReactNode> }) {
  return text.split(/\{(\w+)\}/).map((piece, i) => <Fragment key={i}>{i % 2 === 1 ? parts[piece] : piece}</Fragment>);
}

interface PickProps<T extends string | number> {
  /** For screen readers. The sentence around it says it to everybody else. */
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
}

/** A choice inside a sentence. */
export function Pick<T extends string | number>({ label, value, options, onChange, className }: PickProps<T>) {
  return (
    <select
      className={cn("pick", className)}
      aria-label={label}
      value={value}
      onChange={(event) => onChange(options[event.target.selectedIndex].value)}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
