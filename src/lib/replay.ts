// Server only. Plays a posted recording through the real game, without drawing it, so the leaderboard ranks what the
// recording actually does rather than what the browser claims. Same idea as test/game.mjs: the game runs in its own
// context with a do-nothing DOM.
import vm from "node:vm";
import { startGame } from "../game/engine.js";
import { scoreRun } from "../game/score.mjs";
import type { Recording } from "./recording";

/** time is unrounded, as the game scores it. */
export type Replayed = { finished: boolean; time: number; deaths: number; chips: number; gems: number; stomps: number };

// Any property is another stub, any call returns a stub, numbers read as 0 and lists as empty.
const handler: ProxyHandler<() => void> = {
  get(_, key) {
    if (key === Symbol.toPrimitive) return () => 0;
    if (key === Symbol.iterator) return function* () {};
    if (key === "then") return undefined;
    return stub();
  },
  set: () => true,
  apply: () => stub(),
  construct: () => stub(),
};
const stub = (): object => new Proxy(function () {}, handler);

// The game function's own source, run as an expression so a renamed function still works.
let code: vm.Script | null = null;
const script = () => (code ??= new vm.Script(`'use strict';(${startGame.toString()})({ scoreRun: __scoreRun });`, { filename: "engine.js" }));

/** Loads a fresh copy of the game in replay mode and returns its GIK object. */
function loadReplayer() {
  const storage = new Map<string, string>();
  const timers = (f: typeof setTimeout) => (fn: () => void, ms?: number) => {
    const t = f(fn, ms);
    t.unref?.();
    return t;
  };
  const window: Record<string, unknown> = {
    document: stub(),
    location: { search: "?replay", origin: "http://localhost" },
    localStorage: { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: unknown) => storage.set(k, String(v)), removeItem: (k: string) => storage.delete(k) },
    matchMedia: () => ({ matches: false }),
    navigator: {},
    innerWidth: 1280,
    innerHeight: 720,
    addEventListener() {},
    requestAnimationFrame() {},
    setTimeout: timers(setTimeout),
    setInterval: timers(setInterval as unknown as typeof setTimeout),
    clearInterval,
    clearTimeout,
    performance,
    URLSearchParams,
    TextDecoder,
    atob,
    fetch: async () => ({ ok: false, status: 503, json: async () => ({}) }),
    __scoreRun: scoreRun,
  };
  window.window = window.parent = window.self = window;
  vm.createContext(window);
  script().runInContext(window);
  return window.GIK as { check(rec: Recording, seed: number): Promise<Record<string, unknown>> };
}

/**
 * What the recording produces, or null if it can't be replayed (damaged, or it doesn't end where it says).
 * Rejects (throws) only if the replay couldn't run here at all, or ran past `limitMs`.
 */
export async function replayRun(rec: Recording, seed: number, limitMs = 40_000): Promise<Replayed | null> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, no) => {
    timer = setTimeout(() => no(new Error("Replay took too long.")), limitMs);
  });
  try {
    const r = await Promise.race([loadReplayer().check(rec, seed), timeout]);
    if (r.error || !r.finished || r.steps !== r.end) return null;
    const n = (k: string) => Number(r[k]);
    return { finished: true, time: n("time"), deaths: n("deaths"), chips: n("chips"), gems: n("gems"), stomps: n("stomps") };
  } finally {
    clearTimeout(timer);
  }
}
