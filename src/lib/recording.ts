// Server only. The input recording a Monsoon run is posted with. The server checks its size and shape here, replays
// it (src/lib/replay.ts) and stores it; organisers can also replay it on /organisers (see src/game/engine.js, REPLAY).
import { gunzipSync, gzipSync } from "node:zlib";

export type Recording = { v: 1; g?: string; segs: { at: number; ev: string }[]; end: number };

/** Characters of input events, all segments together. About 4 per key change: many hours of play. */
const MAX_EVENTS = 600_000;
/** 30 days of play at 120 steps a second, far beyond any real run. */
const MAX_STEPS = 120 * 86_400 * 30;
const EVENTS = /^(?:[0-9a-z]{1,7}[A-P]{2})*$/;

const step = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= MAX_STEPS;

/** The recording rebuilt from known fields, or null if it is missing, too big or the wrong shape. Never throws. */
export function readRecording(sent: unknown): Recording | null {
  if (!sent || typeof sent !== "object") return null;
  const { v, g, segs, end } = sent as Record<string, unknown>;
  if (v !== 1 || !step(end) || !Array.isArray(segs) || segs.length < 1 || segs.length > 2000) return null;
  if (g !== undefined && (typeof g !== "string" || g.length > 16)) return null;
  const out: Recording["segs"] = [];
  let size = 0;
  for (const seg of segs) {
    if (!seg || typeof seg !== "object") return null;
    const { at, ev } = seg as Record<string, unknown>;
    if (!step(at) || at > end || at < (out.at(-1)?.at ?? 0) || typeof ev !== "string") return null;
    size += ev.length;
    if (size > MAX_EVENTS || !EVENTS.test(ev)) return null;
    out.push({ at, ev });
  }
  if (out[0].at !== 0) return null;
  return { v: 1, ...(g === undefined ? {} : { g }), segs: out, end };
}

/** Compressed for storage: the events repeat a lot, so this is usually a quarter of the size or less. */
export const packRecording = (rec: Recording) => gzipSync(JSON.stringify(rec)).toString("base64");

export function unpackRecording(packed: string | null): Recording | null {
  if (!packed) return null;
  try {
    return readRecording(JSON.parse(gunzipSync(Buffer.from(packed, "base64")).toString("utf8")));
  } catch {
    return null;
  }
}
