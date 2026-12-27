"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { CloseIcon } from "./icons";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  /** Said when it opens, and shown at its top unless `quiet`. */
  title: string;
  quiet?: boolean;
  /** Beside the page's edge on a phone, and in the middle of a wider screen. */
  children: ReactNode;
  className?: string;
}

/** Paper laid over the page. The browser keeps the focus inside it and gives it back afterwards. */
export function Sheet({ open, onClose, title, quiet, children, className }: SheetProps) {
  const { t } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  // Whatever is pressed beside the paper lands on the <dialog> itself.
  const beside = (event: MouseEvent) => event.target === event.currentTarget && onClose();

  return (
    <dialog ref={dialog} aria-label={title} onClose={onClose} onClick={beside} className={cn("sheet", className)}>
      {open && (
        <div className="px-4 pb-6 sm:px-7">
          <div className="sticky top-0 z-10 -mx-4 flex min-h-14 items-center justify-between gap-4 bg-paper px-4 sm:-mx-7 sm:px-7">
            <h2 className={cn("text-h3 font-bold", quiet && "sr-only")}>{title}</h2>
            <button type="button" onClick={onClose} aria-label={t("reading.close")} className="-me-3 ms-auto grid size-11 shrink-0 place-items-center">
              <CloseIcon />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
