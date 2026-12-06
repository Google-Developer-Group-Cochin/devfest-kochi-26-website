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
      <div className="ink-border flex items-center justify-center gap-4 rounded-[2rem] bg-white px-8 py-6 text-ink">
        <span className="relative flex h-5 w-5" aria-hidden>
          <span className="absolute inset-0 animate-ping rounded-full bg-green opacity-60" />
          <span className="relative h-5 w-5 rounded-full border-2 border-ink bg-green" />
        </span>
        <p className="text-[clamp(1.5rem,2.8vw,2.75rem)] font-bold tracking-tight">Come on up to the stage!</p>
      </div>
    );

  const warn = phase !== "over" && left <= WARN;
  const hot = warn || phase === "over";
  return (
    <div className={`ink-border flex items-center gap-[3vw] rounded-[2rem] px-8 py-5 text-ink transition-colors ${hot ? "bg-pastel-red" : "bg-white"}`}>
      <p
        className={`shrink-0 text-[clamp(4rem,min(11vw,19vh),10rem)] leading-none font-bold tracking-[-0.05em] tabular-nums ${hot ? "text-red" : ""} ${warn ? "animate-pulse" : ""}`}
        role="timer"
        aria-live="off"
      >
        {phase === "over" ? "Time!" : clock(left)}
      </p>
      <div className="min-w-0 flex-1">
        <p className="text-[clamp(1.1rem,1.8vw,1.75rem)] font-bold">{phase === "over" ? "Thank you! Give them a hand." : phase === "running" ? (warn ? "Wrap it up!" : "Pitching now") : "Paused"}</p>
        <div className="ink-border mt-3 h-6 overflow-hidden rounded-full bg-paper" aria-hidden>
          <div className={`h-full border-r-2 border-ink transition-[width] duration-100 ${hot ? "bg-red" : share < 0.5 ? "bg-yellow" : "bg-green"} ${share <= 0 ? "border-r-0" : ""}`} style={{ width: `${share * 100}%` }} />
        </div>
      </div>
    </div>
  );
}
