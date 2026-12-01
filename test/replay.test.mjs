// Recording and replaying Monsoon runs: run with `npm test`.
import assert from "node:assert/strict";
import { test } from "node:test";
import { compareRun } from "../src/game/check.mjs";
import { scoreRun } from "../src/game/score.mjs";
import { packRecording, readRecording, unpackRecording } from "../src/lib/recording.ts";
import { replayRun } from "../src/lib/replay.ts";
import { loadGame, settle } from "./game.mjs";

const SEED = 0x5eed1234;
const STEP = 1 / 120;

/** A repeatable "player": runs right, jumps, dashes and lets go at pseudo-random moments. */
function player(seed = 2) {
  let x = seed;
  const r = () => (x = (Math.imul(x, 1103515245) + 12345) >>> 0) / 4294967296;
  return (GIK, steps) => {
    for (let n = 0; n < steps; n++) {
      if (n % 40 === 0) GIK.press("r");
      if (n % 400 === 390) GIK.release("r");
      if (r() < 0.04) GIK.press("j");
      if (r() < 0.05) GIK.release("j");
      if (r() < 0.004) GIK.press("x");
      if (r() < 0.002) GIK.press("d");
      if (r() < 0.01) GIK.release("d");
      GIK.step(STEP);
    }
  };
}

async function startMonsoon(options) {
  const game = loadGame({ seed: SEED, ...options });
  game.GIK.newGame("monsoon");
  await settle(); // the fake /api/runs answers with the seed
  for (let i = 0; i < 20 && game.GIK.state !== "play"; i++) game.GIK.advance();
  assert.equal(game.GIK.state, "play");
  return game;
}

/** Plays, retries, pauses, quits and continues in a second "tab", like a real player might. */
async function recordRun({ editSave } = {}) {
  const play = player();
  const first = await startMonsoon();
  play(first.GIK, 120 * 45);
  first.GIK.retry(); // R / "Restart this stop"
  play(first.GIK, 120 * 15);
  first.GIK.pauseGame();
  first.GIK.resume();
  play(first.GIK, 120 * 10);
  first.GIK.pauseGame();
  first.GIK.toTitle(); // quit; the save is what's continued

  if (editSave) first.storage.set("gik_prog", JSON.stringify(editSave(JSON.parse(first.storage.get("gik_prog")))));
  const second = loadGame({ seed: SEED, storage: first.storage });
  second.GIK.continueGame();
  assert.equal(second.GIK.state, "play");
  play(second.GIK, 120 * 40);
  second.GIK.pauseGame();

  const G = second.GIK.G;
  const saved = JSON.parse(second.storage.get("gik_prog"));
  const totals = { time: G.time, deaths: G.deaths, chips: G.chips, gems: G.gems, stomps: G.stomps };
  return { rec: saved.rec, totals, steps: G.n };
}

// As the server stores a post: time to 0.1 s, score worked out from the totals.
const posted = (t, finished = false) => ({ ...t, time: Math.round(t.time * 10) / 10, score: scoreRun({ ...t, finished }) });
const replay = (rec, seed = SEED) => loadGame({ query: "?replay" }).GIK.check(rec, seed);
const UNFINISHED = "The replay doesn't reach the end of the game.";

test("gameplay sine and cosine are close to Math's", () => {
  const { GIK } = loadGame();
  let worst = 0;
  for (let x = -2000; x <= 2000; x += 0.0137) worst = Math.max(worst, Math.abs(GIK.dsin(x) - Math.sin(x)));
  assert.ok(worst < 1e-9, `worst error ${worst}`);
});

test("the seed decides the run's randomness", async () => {
  const ph = async (seed) => Array.from((await startMonsoon({ seed })).GIK.W.ens, (e) => e.ph);
  const a = await ph(1);
  const b = await ph(1);
  const c = await ph(2);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
});

test("a recorded run, saved and continued, replays to identical totals", async () => {
  const { rec, totals, steps } = await recordRun();
  assert.equal(rec.segs.length, 2, "one segment for the new run, one for the continue");
  assert.equal(rec.end, steps);
  assert.ok(totals.deaths > 1 && totals.chips > 0, `the script should die and pick things up: ${JSON.stringify(totals)}`);

  const result = await replay(rec);
  assert.equal(result.error, null);
  assert.equal(result.steps, steps);
  // Exactly equal, not just close: the same steps in the same order.
  assert.deepEqual({ time: result.time, deaths: result.deaths, chips: result.chips, gems: result.gems, stomps: result.stomps }, totals);
  // The run isn't finished (a script can't beat the game), which is the only difference reported.
  assert.deepEqual(compareRun(posted(totals), result), [UNFINISHED]);
  // The recording survives the server's checks and storage unchanged.
  assert.deepEqual(unpackRecording(packRecording(readRecording(rec))), readRecording(rec));
});

test("tampered totals show as a mismatch", async () => {
  const { rec, totals } = await recordRun();
  const result = await replay(rec);
  const more = compareRun(posted({ ...totals, chips: totals.chips + 3 }), result);
  assert.ok(more.some((w) => w.startsWith("Chips:")), more.join(" "));
  const deathless = compareRun(posted({ ...totals, deaths: 0 }), result);
  assert.ok(deathless.some((w) => w.startsWith("Deaths:")), deathless.join(" "));
  assert.ok(deathless.some((w) => w.startsWith("Score:")), deathless.join(" "));
  const faster = compareRun({ ...posted(totals), time: posted(totals).time - 20 }, result);
  assert.ok(faster.some((w) => w.startsWith("Time:")), faster.join(" "));
});

test("a tampered recording shows as a mismatch", async () => {
  const { rec, totals } = await recordRun();
  // Never press jump in the first segment (drop the "jump pressed" bit from every token).
  const edited = structuredClone(rec);
  edited.segs[0].ev = edited.segs[0].ev.replace(/([0-9a-z]+)([A-P])([A-P])/g, (_, d, hi, lo) => d + "ABCDEFGHIJKLMNOP"[(hi.charCodeAt(0) - 65) & ~1] + lo);
  assert.notEqual(edited.segs[0].ev, rec.segs[0].ev);
  const why = compareRun(posted(totals), await replay(edited));
  assert.ok(why.length > 1, why.join(" "));

  // A damaged recording is reported, not replayed.
  assert.match((await replay({ ...rec, segs: [{ at: 0, ev: rec.segs[0].ev + "!" }] })).error, /damaged/);
  assert.match((await replay({ ...rec, v: 2 })).error, /Not a recording/);
  assert.match((await replay(rec, null)).error, /seed/);
});

test("an edited save shows as a mismatch", async () => {
  const { rec, totals } = await recordRun({ editSave: (s) => ({ ...s, chips: s.chips + 7, deaths: 0 }) });
  const why = compareRun(posted(totals), await replay(rec));
  assert.ok(why.some((w) => w.startsWith("Chips:")), why.join(" "));
  assert.ok(why.some((w) => w.startsWith("Deaths:")), why.join(" "));
});

// Cheat: jump straight to the Launch Key at the end of the game.
function teleport({ W, P }) {
  W.exitHidden = false;
  W.boss.dead = true;
  P.x = W.exit.x - 5;
  P.y = W.exit.y - P.h / 2;
  P.vx = P.vy = 0;
}

test("finishing keeps the recording with the score, and a teleport doesn't replay", async () => {
  const { GIK, storage } = await startMonsoon();
  player()(GIK, 120 * 5);
  teleport(GIK);
  for (let i = 0; i < 1000 && GIK.state === "play"; i++) GIK.step(STEP);
  assert.equal(GIK.state, "end");
  const pending = JSON.parse(storage.get("gik_pending"));
  assert.equal(pending.rec.end, GIK.G.n);
  assert.ok(!storage.has("gik_prog"));

  const why = compareRun(posted(GIK.G, true), await replay(pending.rec));
  assert.ok(why.includes(UNFINISHED), why.join(" "));
});

test("a replay that reaches the end matches", async () => {
  // The only way a script reaches the end: the same teleport at the same step, live and in the replay.
  const live = await startMonsoon();
  player()(live.GIK, 120 * 5);
  const at = live.GIK.G.n;
  teleport(live.GIK);
  for (let i = 0; i < 1000 && live.GIK.state === "play"; i++) live.GIK.step(STEP);
  const rec = JSON.parse(live.storage.get("gik_pending")).rec;

  const { GIK } = loadGame({ query: "?replay" });
  const r = GIK.watch(rec, SEED, 1);
  while (!r.done) {
    r.tick();
    if (GIK.G.n === at && !GIK.W.boss.dead) teleport(GIK);
  }
  const result = r.result();
  assert.equal(result.finished, true);
  assert.deepEqual(compareRun(posted(live.GIK.G, true), result), []);
  assert.ok(compareRun({ ...posted(live.GIK.G, true), score: 99999 }, result).some((w) => w.startsWith("Score:")));
});

test("the server keeps well-formed recordings and refuses junk", async () => {
  const { rec } = await recordRun();
  assert.ok(readRecording(rec));
  assert.equal(readRecording(null), null);
  assert.equal(readRecording({ ...rec, v: 2 }), null);
  assert.equal(readRecording({ ...rec, segs: [{ at: 5, ev: "" }] }), null);
  assert.equal(readRecording({ ...rec, segs: [{ at: 0, ev: "<script>" }] }), null);
  assert.equal(readRecording({ ...rec, segs: [{ at: 0, ev: "1AB".repeat(300_000) }] }), null);
  assert.equal(readRecording({ ...rec, end: -1 }), null);
  // Unknown fields are dropped before storing.
  assert.equal("x" in readRecording({ ...rec, x: "junk" }), false);
});

test("the server's own replay ranks nothing that doesn't reach the end", async () => {
  const { rec } = await recordRun();
  assert.equal(await replayRun(rec, SEED), null);
  assert.equal(await replayRun({ ...rec, segs: [{ at: 0, ev: rec.segs[0].ev + "!" }] }, SEED), null);

  // A teleport to the end finishes live, but not in the server's replay.
  const { GIK, storage } = await startMonsoon();
  player()(GIK, 120 * 5);
  teleport(GIK);
  for (let i = 0; i < 1000 && GIK.state === "play"; i++) GIK.step(STEP);
  assert.equal(GIK.state, "end");
  assert.equal(await replayRun(JSON.parse(storage.get("gik_pending")).rec, SEED), null);
});
