import assert from "node:assert/strict";
import { defaultReaderLevel, buildSimplifyPrompt, validateSimplifyInput, rulesFor, coverageLabel } from "../lib/simplify-rules.ts";
import { simplifyText, type SimplifyDependencies, type SimplifyResult } from "../lib/simplify-engine.ts";
import { LEVEL_RULES } from "../lib/graded-check.ts";

for (const [profile, expected] of [["A1", "A1"], ["A2", "A1"], ["B1", "A2"], ["B2", "B1"], ["C1", "B2"], ["C2", "C1"], [null, "A2"], ["invalid", "A2"]]) assert.equal(defaultReaderLevel(profile), expected);
for (const level of ["A1", "A2", "B1", "B2"] as const) {
  const rules = rulesFor(level), prompt = buildSimplifyPrompt(level);
  assert.equal(rules.bandLimit, LEVEL_RULES[level].bandLimit);
  assert.ok(prompt.includes(`at most ${rules.sentenceLimit} words`));
  assert.ok(prompt.includes(`band <= ${rules.bandLimit}`));
  assert.ok(prompt.includes(rules.grammar));
  assert.ok(prompt.includes("Do not summarize"));
  assert.ok(prompt.includes("dialogue as dialogue"));
}
assert.match(buildSimplifyPrompt("C1"), /archaic.*modern/);
assert.match(buildSimplifyPrompt("A1", Array.from({ length: 20 }, (_, n) => `word${n}`)), /word11/);
assert.doesNotMatch(buildSimplifyPrompt("A1", Array.from({ length: 20 }, (_, n) => `word${n}`)), /word12/);
for (const body of [null, {}, { text: "", level: "A1" }, { text: " ", level: "A1" }, { text: 1, level: "A1" }, { text: "x", level: "C2" }, { text: "x", level: "a1" }, { text: "x" }, { text: "x".repeat(2001), level: "A1" }]) assert.equal(validateSimplifyInput(body), null);
assert.ok(validateSimplifyInput({ text: "x".repeat(2000), level: "C1" }));
assert.equal(coverageLabel("A1", null, null), "A1 · belum diperiksa");
assert.equal(coverageLabel("B2", 80, false), "B2 · sebagian kata di atas level");
assert.doesNotMatch(coverageLabel("C1", null, null), /%/);

const cache = new Map<string, SimplifyResult>();
let calls = 0, limits = 0, reads = 0, outputs = ["I go home."];
const deps: SimplifyDependencies = {
  readCache: async key => { reads++; return cache.get(JSON.stringify(key)) ?? null; },
  writeCache: async (key, result) => { cache.set(JSON.stringify(key), result); },
  coreWords: async () => [{ word: "i", band: 1 }, { word: "go", band: 2 }, { word: "home", band: 3 }],
  generate: async () => { calls++; return outputs.shift() ?? "I go home."; },
  limit: async () => { limits++; return null; },
};
const result = (v: SimplifyResult | Response) => { assert.ok(!(v instanceof Response)); return v as SimplifyResult; };
assert.equal(result(await simplifyText("original", "A1", deps)).cached, false);
assert.equal(calls, 1);
assert.equal(result(await simplifyText("original", "A1", deps)).cached, true);
assert.equal(calls, 1); assert.equal(limits, 1);
await simplifyText("original", "A1", deps, 2); assert.equal(calls, 2);
await simplifyText("original ", "A1", deps); assert.equal(calls, 3); // hash persis, tanpa trim
calls = 0; outputs = ["I venture home.", "I go home."];
const better = result(await simplifyText("retry-better", "A1", deps));
assert.equal(calls, 2); assert.equal(better.coveragePct, 100); assert.equal(better.simplifiedText, "I go home.");
assert.equal(result(await simplifyText("retry-better", "A1", deps)).cached, true); assert.equal(calls, 2);
calls = 0; outputs = ["I venture home.", "Obscure arcane mystery."];
const worse = result(await simplifyText("retry-worse", "A1", deps));
assert.equal(calls, 2); assert.equal(worse.simplifiedText, "I venture home."); assert.equal(worse.meetsTarget, false);
calls = 0; outputs = ["Complex literary text."];
assert.equal(result(await simplifyText("c1", "C1", deps)).coveragePct, null); assert.equal(calls, 1);
calls = 0;
const unknown = result(await simplifyText("unavailable words", "A2", { ...deps, coreWords: async () => [] }));
assert.equal(unknown.meetsTarget, null); assert.equal(calls, 1);
const denied = new Response("limited", { status: 429 });
assert.equal(await simplifyText("limited", "A1", { ...deps, limit: async () => denied }), denied);
calls = 0;
await simplifyText("wrong-level", "A1", { ...deps, readCache: async () => ({ ...better, level: "B2" }) });
assert.equal(calls, 1);
assert.ok(reads > 0);
console.log("LULUS aturan, input, cache, versi/hash, kuota, retry terbaik, fallback, C1, level cache.");
