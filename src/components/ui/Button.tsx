import Link from "next/link";
import { cn } from "@/lib/utils";
import { forwardRef, type ButtonHTMLAttributes, type ComponentProps } from "react";

type ButtonVariant = "primary" | "outline" | "ghost";
type ButtonSize = "md" | "lg";

interface Look {
  /** Ink filled in, an ink line round it, or only the words. */
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

// One recipe, so a <button> and a link that looks like one are the same.
function buttonClassName({ variant = "primary", size = "md", className }: Look) {
  return cn(
    "inline-flex min-h-tap min-w-tap items-center justify-center gap-2.5 rounded border text-center leading-tight transition-colors",
    "disabled:cursor-default disabled:opacity-40 aria-disabled:pointer-events-none aria-disabled:opacity-40",
    variant === "primary" && "border-ink bg-ink font-medium text-paper hover:border-soft hover:bg-soft",
    variant === "outline" && "border-ink hover:bg-wash",
    variant === "ghost" && "border-transparent px-0 underline decoration-1 underline-offset-[0.22em] hover:decoration-2",
    variant !== "ghost" && (size === "lg" ? "px-6 py-3" : "px-4 py-1.5"),
    className,
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & Look;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, type = "button", ...props },
  ref,
) {
  return <button ref={ref} type={type} className={buttonClassName({ variant, size, className })} {...props} />;
});

export function ButtonLink({ className, variant, size, ...props }: Omit<ComponentProps<typeof Link>, "className"> & Look) {
  return <Link className={buttonClassName({ variant, size, className })} {...props} />;
}
