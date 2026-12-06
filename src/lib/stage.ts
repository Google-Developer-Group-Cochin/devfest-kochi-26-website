// What the big screen is showing, shared between the organiser's phone (/pitch/admin) and the screen (/pitch): who the
// wheel last stopped on and their pitch timer. Pure rules, shared by the server, both pages and the tests.

export type Entrant = { id: string; name: string; title: string };
export type Picked = Entrant & { at: string };

/** Not started: no timer at all. Running: `endsAt` is set (ms). Paused: `endsAt` is null and `left` seconds remain. */
export type Timer = { length: number; endsAt: number | null; left: number };

/**
 * `seq` goes up with every spin, so a screen can tell a new spin from one it has already played. `pool` is everyone
 * who was in the draw for that spin, so the screen can turn the wheel they were picked from.
 */
export type Stage = { seq: number; winner: Picked | null; pool: Entrant[]; timer: Timer | null };

export const EMPTY_STAGE: Stage = { seq: 0, winner: null, pool: [], timer: null };

/** How long a pitch can be, in seconds. */
export const PITCH_MIN = 15;
export const PITCH_MAX = 30 * 60;
export const validLength = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= PITCH_MIN && (n as number) <= PITCH_MAX;

/** How long the screen's wheel turns; the organiser's phone waits this long before showing the winner as on screen. */
export const SPIN_MS = 7500;

export type TimerAction = { do: "start"; length: number } | { do: "pause" } | { do: "resume" } | { do: "more"; seconds: number } | { do: "done" };

/** Seconds left on a timer at `now` (ms). */
export const remaining = (t: Timer, now: number) => (t.endsAt === null ? t.left : Math.max(0, (t.endsAt - now) / 1000));

/** Reads an action the organiser's phone sent. */
export function parseTimerAction(sent: unknown): TimerAction | null {
  if (!sent || typeof sent !== "object") return null;
  const a = sent as Record<string, unknown>;
  if (a.do === "start") return validLength(a.length) ? { do: "start", length: a.length } : null;
  if (a.do === "more") return a.seconds === 30 ? { do: "more", seconds: 30 } : null;
  if (a.do === "pause" || a.do === "resume" || a.do === "done") return { do: a.do };
  return null;
}

/** The stage after an action, or null when the action makes no sense right now (nobody on stage, nothing to pause…). */
export function applyTimer(stage: Stage, action: TimerAction, now: number): Stage | null {
  if (!stage.winner) return null;
  const t = stage.timer;
  switch (action.do) {
    case "start":
      return { ...stage, timer: { length: action.length, endsAt: now + action.length * 1000, left: action.length } };
    case "pause":
      return t && t.endsAt !== null && remaining(t, now) > 0 ? { ...stage, timer: { ...t, endsAt: null, left: remaining(t, now) } } : null;
    case "resume":
      return t && t.endsAt === null && t.left > 0 ? { ...stage, timer: { ...t, endsAt: now + t.left * 1000 } } : null;
    case "more": {
      if (!t) return null;
      const left = remaining(t, now) + action.seconds;
      const paused = t.endsAt === null;
      // Paused stays paused, with more time. Running, or already over, runs on from now.
      return { ...stage, timer: { length: t.length + action.seconds, endsAt: paused ? null : now + left * 1000, left } };
    }
    case "done":
      return { ...stage, winner: null, timer: null };
  }
}

/** Reads a stored stage; anything unreadable is an empty stage. */
export function parseStage(raw: unknown): Stage {
  if (typeof raw !== "string") return EMPTY_STAGE;
  try {
    const s = JSON.parse(raw) as Stage;
    return typeof s.seq === "number" && Array.isArray(s.pool) ? { seq: s.seq, winner: s.winner ?? null, pool: s.pool, timer: s.timer ?? null } : EMPTY_STAGE;
  } catch {
    return EMPTY_STAGE;
  }
}
