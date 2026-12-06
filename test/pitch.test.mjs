// The talk draw's rules and its wheel: run with `npm test`.
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkEntry, LIMITS, validToken } from "../src/lib/pitch-rules.ts";
import { landing, sliceAt } from "../src/lib/wheel.ts";

const entry = { name: "Mathews Shaji", title: "Shipping agents on a budget", pitch: "What broke when we let an agent deploy our services, and the guardrails that fixed it." };

test("the wheel stops on the slice it was told to", () => {
  for (let count = 1; count <= 150; count++) {
    for (let index = 0; index < count; index++) {
      for (const offset of [-0.49, -0.25, 0, 0.25, 0.49]) {
        for (const from of [0, 37.5, 359.9, 1234.56, 9000]) {
          const to = landing(index, count, from, 6, offset);
          assert.equal(sliceAt(to, count), index, `slice ${index} of ${count}, offset ${offset}, from ${from}`);
          assert.ok(to >= from + 6 * 360, "never turns back");
        }
      }
    }
  }
});

test("a fraction of a turn doesn't move where the wheel stops", () => {
  // The spin lengthens itself by a random amount; only whole turns may count, or the wheel lands on someone else.
  for (let count = 2; count <= 40; count++) {
    for (let index = 0; index < count; index++) {
      for (const turns of [6.01, 6.4, 6.5, 6.99, 7.5]) {
        assert.equal(sliceAt(landing(index, count, 0, turns, 0.2), count), index, `slice ${index} of ${count}, ${turns} turns`);
      }
    }
  }
});

test("the slice under the pointer follows the wheel round", () => {
  // Four slices: 0 at the top, then clockwise. Turning the wheel clockwise brings the slice before the pointer round.
  assert.equal(sliceAt(0, 4), 0);
  assert.equal(sliceAt(45, 4), 3);
  assert.equal(sliceAt(90, 4), 3);
  assert.equal(sliceAt(91, 4), 2);
  assert.equal(sliceAt(360, 4), 0);
  assert.equal(sliceAt(-45, 4), 0);
  assert.equal(sliceAt(-91, 4), 1);
  assert.equal(sliceAt(1234.5, 1), 0);
});

test("a pitch is tidied up before it is stored", () => {
  const checked = checkEntry({ name: "  Mathews   Shaji ", title: "Shipping\nagents", pitch: "  What broke, and the guardrails that fixed it.  " });
  assert.deepEqual(checked, { ok: true, value: { name: "Mathews Shaji", title: "Shipping agents", pitch: "What broke, and the guardrails that fixed it." } });
});

test("names may be in any script, with the joiners Malayalam uses", () => {
  for (const name of ["മലയാളം", "അവന്\u200c", "അവന്\u200d", "A. K. Kumar", "Raul John Aju", "José-María O'Neill"]) {
    assert.equal(checkEntry({ ...entry, name }).ok, true, name);
  }
});

test("a pitch without a usable name, title or pitch is refused, with the reason", () => {
  const bad = [
    { name: "M" },
    { name: "Mathews\u200bShaji" }, // padded with an invisible character
    { name: "\u200cMathews" }, // starts with a joiner
    { name: "🙂" },
    { name: "x".repeat(LIMITS.name + 1) },
    { name: 42 },
    { title: "AI" },
    { title: "x".repeat(LIMITS.title + 1) },
    { title: "Agents\u0000" },
    { pitch: "Too short" },
    { pitch: "x".repeat(LIMITS.pitch + 1) },
    { pitch: null },
  ];
  for (const change of bad) {
    const checked = checkEntry({ ...entry, ...change });
    assert.equal(checked.ok, false, JSON.stringify(change));
    assert.ok(checked.error.length > 10);
  }
});

test("a device's code is a long run of letters, digits, dashes or underscores", () => {
  assert.equal(validToken("0123456789abcdef0123456789abcdef"), true);
  assert.equal(validToken("a-b_c-d_e-f_g-h_i-j_k-l_m-n_"), true);
  assert.equal(validToken("short"), false);
  assert.equal(validToken("x".repeat(65)), false);
  assert.equal(validToken("0123456789abcdef 0123456789abcdef"), false);
  assert.equal(validToken(12345678901234567890), false);
});

import { applyTimer, EMPTY_STAGE, parseStage, parseTimerAction, remaining } from "../src/lib/stage.ts";

const onStage = { ...EMPTY_STAGE, seq: 1, winner: { id: "a", name: "A", title: "T", at: "2026-12-06T10:00:00.000Z" }, pool: [{ id: "a", name: "A", title: "T" }] };

test("the pitch timer starts, pauses, resumes and gets more time", () => {
  const started = applyTimer(onStage, { do: "start", length: 60 }, 1000);
  assert.equal(remaining(started.timer, 1000), 60);
  assert.equal(remaining(started.timer, 31_000), 30);
  const paused = applyTimer(started, { do: "pause" }, 31_000);
  assert.equal(paused.timer.endsAt, null);
  assert.equal(remaining(paused.timer, 999_999), 30, "a paused timer doesn't run");
  const more = applyTimer(paused, { do: "more", seconds: 30 }, 50_000);
  assert.equal(more.timer.endsAt, null, "more time keeps it paused");
  assert.equal(remaining(more.timer, 50_000), 60);
  const resumed = applyTimer(more, { do: "resume" }, 100_000);
  assert.equal(remaining(resumed.timer, 130_000), 30);
  // Over, then 30 more seconds: it runs again from now.
  const over = applyTimer(onStage, { do: "start", length: 15 }, 0);
  assert.equal(remaining(over.timer, 20_000), 0);
  assert.equal(applyTimer(over, { do: "pause" }, 20_000), null, "nothing to pause once it is over");
  const extra = applyTimer(over, { do: "more", seconds: 30 }, 20_000);
  assert.equal(remaining(extra.timer, 20_000), 30);
  assert.equal(remaining(extra.timer, 35_000), 15);
});

test("the timer needs someone on stage, and done clears the stage", () => {
  assert.equal(applyTimer(EMPTY_STAGE, { do: "start", length: 60 }, 0), null);
  const done = applyTimer(applyTimer(onStage, { do: "start", length: 60 }, 0), { do: "done" }, 5000);
  assert.equal(done.winner, null);
  assert.equal(done.timer, null);
  assert.equal(done.seq, 1, "done doesn't count as a spin");
});

test("only sensible timer actions are accepted", () => {
  assert.deepEqual(parseTimerAction({ do: "start", length: 90 }), { do: "start", length: 90 });
  assert.equal(parseTimerAction({ do: "start", length: 5 }), null);
  assert.equal(parseTimerAction({ do: "start", length: 99999 }), null);
  assert.equal(parseTimerAction({ do: "start", length: 60.5 }), null);
  assert.equal(parseTimerAction({ do: "more", seconds: 600 }), null);
  assert.equal(parseTimerAction({ do: "explode" }), null);
  assert.equal(parseTimerAction("pause"), null);
  assert.deepEqual(parseStage("not json"), EMPTY_STAGE);
  assert.deepEqual(parseStage(null), EMPTY_STAGE);
});
