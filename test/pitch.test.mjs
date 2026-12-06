// The talk draw's rules and its wheel: run with `npm test`.
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkEntry, LIMITS, validToken } from "../src/lib/pitch-rules.ts";

const entry = { name: "Mathews Shaji", title: "Shipping agents on a budget", pitch: "What broke when we let an agent deploy our services, and the guardrails that fixed it." };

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
