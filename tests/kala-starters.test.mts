import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";
const repo = path.resolve(process.argv[2] || ".");
const K: typeof import("../lib/kala-starters") = await import(pathToFileURL(path.join(repo, "lib/kala-starters.ts")).href);
assert.ok(K.KALA_STARTER_BANK.length >= 48);
assert.equal(new Set(K.KALA_STARTER_BANK.map(s => s.id)).size, K.KALA_STARTER_BANK.length);
const categories = [...new Set(K.KALA_STARTER_BANK.map(s => s.category))];
assert.equal(categories.length, 6);
for (const category of categories) assert.ok(K.KALA_STARTER_BANK.filter(s => s.category === category).length >= 6);
for (const original of K.KALA_STARTERS) assert.ok(K.KALA_STARTER_BANK.some(s => s.text === original));
for (const s of K.KALA_STARTER_BANK) {
  assert.ok(K.STARTER_LEVELS.indexOf(s.min) <= K.STARTER_LEVELS.indexOf(s.max));
  assert.ok(s.text.length <= 300);
}
let seed = 17;
const rng = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
for (const level of [...K.STARTER_LEVELS, undefined, null, "A0", "invalid"]) {
  let excludeIds: string[] = [];
  for (let n = 0; n < 80; n++) {
    const set = K.pickStarters({ level, excludeIds, rng });
    assert.equal(set.length, 4);
    assert.equal(new Set(set.map(s => s.category)).size, 4);
    assert.ok(set.every(s => K.starterFits(s, level)));
    assert.ok(set.every(s => !excludeIds.includes(s.id)));
    excludeIds = set.map(s => s.id);
  }
}
for (let n = 0; n < 100; n++) {
  const set = K.pickStarters({ level: "B1", personal: { savedWord: "wonder", dueWord: "quiet", bookTitle: "A Little Story" }, rng });
  assert.equal(set.length, 4);
  assert.equal(new Set(set.map(s => s.category)).size, 4);
  assert.equal(set.filter(s => s.personal).length, 2);
  const next = K.pickStarters({ personal: { savedWord: "wonder", dueWord: "quiet", bookTitle: "A Little Story" }, excludeIds: set.map(s => s.id), rng });
  assert.ok(next.every(s => !set.some(old => old.id === s.id)));
  assert.ok(next.filter(s => s.personal).length <= 2);
}
assert.equal(K.pickStarters({ count: 2, rng }).length, 2);
assert.equal(K.pickStarters({ count: 1, categories: ["kosakata"], rng })[0].category, "kosakata");
assert.equal(K.pickStarters({ count: 0 }).length, 0);
assert.equal(K.pickStarters({ excludeIds: K.KALA_STARTER_BANK.map(s => s.id), rng }).length, 4);
assert.equal(K.pickStarters({ rng: () => 1 }).length, 4);
assert.equal(K.pickStarters({ rng: () => NaN }).length, 4);
const a = K.pickStarters({ rng: () => 0.25 }), b = K.pickStarters({ rng: () => 0.25 });
assert.deepEqual(a, b);
assert.equal(K.personalStarters({ savedWord: "\u0000<word>\n" })[0].text, "Apa arti word dan contoh pemakaiannya?");
assert.deepEqual(K.personalStarters({ savedWord: "   ", bookTitle: null }), []);
assert.ok(K.personalStarters({ bookTitle: "x".repeat(1000) })[0].text.length < 300);
assert.equal(new Set(K.KALA_GREETINGS).size, 6);
assert.match(K.pickGreeting(8, () => 0.99), /pagi/);
assert.match(K.pickGreeting(14, () => 0.99), /siang/);
assert.match(K.pickGreeting(21, () => 0.99), /malam/);
for (let i = 0; i < 3; i++) assert.equal(K.pickGreeting(8, () => (i + 0.1) / 4), K.KALA_GREETINGS[i]);
console.log("ok - bank, CEFR, categories, personal cap, exclusions, deterministic RNG, bounds and device-time greetings");
