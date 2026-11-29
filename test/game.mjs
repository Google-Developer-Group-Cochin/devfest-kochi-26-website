// Runs the game (src/game/engine.js) in Node with a do-nothing DOM, so tests can drive the real game code.
// Drawing and sound calls go to stubs; gameplay, saves (an in-memory localStorage) and replays run for real.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { scoreRun } from "../src/game/score.mjs";

// The module, as a plain script: startGame() is declared, then called the way GameScreen.tsx calls it.
const source = readFileSync(new URL("../src/game/engine.js", import.meta.url), "utf8");
if (!source.includes("\nexport function startGame(")) throw new Error("engine.js should export startGame()");
const code = "'use strict';" + source.replace("\nexport function startGame(", "\nfunction startGame(") + "\nstartGame({ scoreRun: __scoreRun });";

// Any property is another stub, any call returns a stub, numbers read as 0 and lists as empty.
const handler = {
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
const stub = () => new Proxy(function () {}, handler);

/**
 * @param {{query?: string, seed?: number, storage?: Map<string, string>}} options
 *   seed: what the fake /api/runs hands out; storage: share it between two loads to continue a saved run
 */
export function loadGame({ query = "", seed = 12345, storage = new Map() } = {}) {
  // Long timers (the 10 s registration timeout, story typing) mustn't keep the test process alive.
  const timers = (f) => (fn, ms) => {
    const t = f(fn, ms);
    if (ms > 100) t.unref();
    return t;
  };
  const window = {
    document: stub(),
    location: { search: query, origin: "http://localhost" },
    localStorage: { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)), removeItem: (k) => storage.delete(k) },
    matchMedia: () => ({ matches: false }),
    navigator: {},
    innerWidth: 1280,
    innerHeight: 720,
    addEventListener() {},
    requestAnimationFrame() {},
    setTimeout: timers(setTimeout),
    setInterval: timers(setInterval),
    clearInterval,
    clearTimeout,
    performance,
    URLSearchParams,
    TextDecoder,
    atob,
    __scoreRun: scoreRun, // handed to startGame() only
    fetch: async (path) =>
      path === "/api/runs"
        ? { ok: true, json: async () => ({ run: "00000000-0000-4000-8000-000000000000", seed }) }
        : { ok: false, status: 503, json: async () => ({ error: "offline in tests" }) },
  };
  window.window = window.parent = window.self = window;
  vm.createContext(window);
  vm.runInContext(code, window, { filename: "src/game/engine.js" });
  return { GIK: window.GIK, storage };
}

/** Lets pending promises (the fake network) settle. */
export const settle = () => new Promise((r) => setImmediate(r));
