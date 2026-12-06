"use client";

import { useEffect, useRef, useState } from "react";
import { remaining, type Timer } from "@/lib/stage";
import { note } from "./PitchWheel";

const WARN = 15; // seconds left when the clock turns red

export const clock = (seconds: number) => {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** The time now on the server's clock, ticking ten times a second while a timer runs. An interval rather than
    animation frames, so it keeps counting even if the tab is in the background. */
export function useServerNow(offset: number, ticking: boolean) {
  const [now, setNow] = useState(() => Date.now() + offset);
  useEffect(() => {
    // Picks up a new offset or a timer that has just started without waiting for the first tick.
    const update = () => setNow(Date.now() + offset);
    const first = setTimeout(update, 0);
    if (!ticking) return () => clearTimeout(first);
    const timer = setInterval(update, 100);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [offset, ticking]);
  return now;
}

/** Where a timer is: not started, running, paused or over. */
export function timerState(t: Timer | null, now: number) {
  if (!t) return { phase: "waiting" as const, left: 0, share: 1 };
  const left = remaining(t, now);
  const phase = left <= 0 ? ("over" as const) : t.endsAt === null ? ("paused" as const) : ("running" as const);
  return { phase, left, share: Math.min(1, left / t.length) };
}

/**
 * The picked person's countdown on the big screen, big enough to read from the back of the hall. The organiser runs it
 * from /pitch/admin; this only shows it.
 */
export default function StageTimer({ timer, offset, sound }: { timer: Timer | null; offset: number; sound: boolean }) {
  const now = useServerNow(offset, Boolean(timer && timer.endsAt !== null));
  const { phase, left, share } = timerState(timer, now);

  // A beep for each of the last five seconds and a sound at the end, only for a countdown seen running on this screen.
  const last = useRef<number | null>(null);
  useEffect(() => {
    const whole = Math.ceil(left);
    const before = last.current;
    last.current = phase === "running" || phase === "over" ? whole : null;
    if (!sound || before === null || whole === before) return;
    if (whole > 0 && whole <= 5) note(660, 0, 0.12, 0.12);
    if (whole === 0 && before > 0) [0, 0.25, 0.5].forEach((d) => note(392, d, 0.35, 0.2));
  }, [left, phase, sound]);

  if (phase === "waiting")
    return (
      <p className="flex items-center gap-3 text-[clamp(1.5rem,2.5vw,2.25rem)] font-bold lg:justify-end">
        <span className="h-4 w-4 animate-pulse rounded-full bg-green" aria-hidden />
        Come on up to the stage!
      </p>
    );

  const warn = phase !== "over" && left <= WARN;
  return (
    <div className="lg:min-w-[min(36vw,560px)] lg:text-right">
      <p
        className={`text-[clamp(5rem,15vw,13rem)] leading-none font-bold tracking-[-0.04em] tabular-nums ${phase === "over" ? "text-halftone-red" : warn ? "animate-pulse text-halftone-red" : ""}`}
        role="timer"
        aria-live="off"
      >
        {phase === "over" ? "Time!" : clock(left)}
      </p>
      <div className="mt-4 h-4 overflow-hidden rounded-full border-2 border-white/80 bg-white/10" aria-hidden>
        <div className={`h-full transition-[width] duration-100 ${warn || phase === "over" ? "bg-halftone-red" : share < 0.5 ? "bg-yellow" : "bg-green"}`} style={{ width: `${share * 100}%` }} />
      </div>
      <p className="mt-3 text-xl text-white/75">{phase === "over" ? "Thank you! Give them a hand." : phase === "running" ? "Pitching now" : "Paused"}</p>
    </div>
  );
}
