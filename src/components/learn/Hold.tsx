"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Button } from "@/components/ui/Button";
import { useTranslation } from "@/lib/i18n";
import type { Ink } from "@/lib/inks";
import { beatsPhrase } from "@/lib/beats";
import { cn, toArabicIndic } from "@/lib/utils";

const LONGEST = 6;
// A press shorter than this starts the count and leaves it running, for anybody who can't keep a button down.
const TAP_MS = 250;
// Nobody lets go exactly on the beat.
const SLACK = 0.25;

interface HoldProps {
  /** The lengths that are right, in beats. */
  beats: number[];
  ink: Ink;
  /** How long a beat is, in ms. */
  pace: number;
  /** Says how to use it until it has been used. */
  explain?: boolean;
}

/** Keep the button pressed for as long as you hold the sound, and see how many beats it was. */
export function Hold({ beats, ink, pace, explain }: HoldProps) {
  const { t, isAr } = useTranslation();
  const [running, setRunning] = useState(false);
  // Whole beats so far, or held when it stopped.
  const [count, setCount] = useState(0);
  const [held, setHeld] = useState<number | null>(null);
  const [tapped, setTapped] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const started = useRef(0);
  const num = (n: number) => (isAr ? toArabicIndic(n) : String(n));

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    let before = 0;
    const tick = (now: number) => {
      const at = (now - started.current) / pace;
      if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, at / LONGEST)})`;
      const whole = Math.floor(at);
      if (whole !== before) {
        before = whole;
        setCount(whole);
        if (whole <= LONGEST) navigator.vibrate?.(12);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, pace]);

  const start = () => {
    started.current = performance.now();
    setCount(0);
    setHeld(null);
    setTapped(false);
    setRunning(true);
  };
  const stop = () => {
    const at = (performance.now() - started.current) / pace;
    setRunning(false);
    setHeld(Math.floor(at + SLACK));
    setCount(Math.floor(at + SLACK));
  };
  const press = () => (running ? stop() : start());
  const release = () => {
    if (!running) return;
    if (performance.now() - started.current > TAP_MS) stop();
    else setTapped(true);
  };

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    press();
  };
  const onKey = (event: KeyboardEvent, act: () => void) => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (!event.repeat) act();
  };

  const right = held !== null && beats.includes(held);
  const result =
    held === null
      ? null
      : `${t(held > LONGEST ? "madd.heldPast" : "madd.held").replace("{beats}", isAr && held === 2 ? "حركتين" : beatsPhrase([held], isAr))} ${
          right ? t("madd.right") : t("madd.shouldBe").replace("{beats}", beatsPhrase(beats, isAr))
        }`;

  return (
    <div className="mt-6 grid max-w-[44rem] items-center gap-x-10 gap-y-5 sm:grid-cols-[auto_minmax(0,1fr)] print:block">
      <Button
        size="lg"
        variant={running ? "primary" : "outline"}
        className="min-w-[11rem] touch-manipulation select-none justify-self-start [-webkit-touch-callout:none] print:hidden"
        onPointerDown={onPointerDown}
        onPointerUp={release}
        onPointerCancel={release}
        onKeyDown={(event) => onKey(event, press)}
        onKeyUp={(event) => onKey(event, release)}
        onContextMenu={(event) => event.preventDefault()}
      >
        {running ? t(tapped ? "madd.pressAgain" : "madd.letGo") : t("madd.pressAndHold")}
      </Button>

      <div aria-hidden="true" className="pe-3">
        <div className="relative h-4 border-b border-ink">
          <div
            ref={bar}
            className="absolute inset-0 origin-left scale-x-0 rtl:origin-right"
            style={{ background: `var(--letter-${ink})` }}
          />
        </div>
        <ol className="grid grid-cols-6">
          {Array.from({ length: LONGEST }, (_, i) => i + 1).map((n) => (
            <li
              key={n}
              className={cn(
                "relative -me-[0.5em] pt-1.5 text-end tabular-nums before:absolute before:end-[0.5em] before:top-0 before:h-1.5 before:w-px before:bg-ink",
                beats.includes(n) ? "font-bold" : "text-soft",
                (running || held !== null) && count < n && "opacity-50",
              )}
              style={beats.includes(n) ? { color: `var(--note-${ink})` } : undefined}
            >
              <span className="inline-block w-[1em] text-center">{num(n)}</span>
            </li>
          ))}
        </ol>
      </div>
      <p className="min-h-[1.4em] sm:col-span-2 print:hidden" aria-live="polite">
        {result ?? (explain && <span className="text-soft">{t("madd.howTo")}</span>)}
      </p>
    </div>
  );
}
