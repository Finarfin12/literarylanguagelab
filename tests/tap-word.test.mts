// Uji word-at-point, pembeda ketukan, frasa dari seleksi, dan petunjuk pertama kali (docs/v6/19).
//   node --no-warnings tests/tap-word.test.mts <path-repo>
import assert from "node:assert/strict";
import { setup } from "./helpers/setup.mts";

const { load } = await setup(process.argv[2]);
const w = await load("lib/reader/word-at-point.ts");
const t = await load("lib/reader/tap.ts");
const h = await load("lib/onboarding/tap-word-hint.ts");

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

const text = 'To Sherlock Holmes she is always _the_ woman. "I don\'t mind," said a well-known man; mind. Dogs\' day.';

test("kata biasa: caret di awal, tengah, dan tepi akhir", () => {
  assert.deepEqual(w.wordAtOffset(text, 3), { word: "Sherlock", start: 3, end: 11 });
  assert.equal(w.wordAtOffset(text, 7).word, "Sherlock");
  assert.equal(w.wordAtOffset(text, 11).word, "Sherlock"); // tepat di akhir kata
});
test("tanda baca di tepi dibuang: mind. → mind, kutip dan koma tidak ikut", () => {
  const i = text.indexOf("mind.");
  assert.equal(w.wordAtOffset(text, i + 2).word, "mind");
  assert.equal(w.wordAtOffset(text, i + 4).word, "mind"); // caret tepat sebelum titik
  assert.equal(w.wordAtOffset(text, text.indexOf('"I') + 2).word, "I");
});
test("_the_ → the (garis bawah bukan bagian kata)", () => {
  const i = text.indexOf("_the_");
  const hit = w.wordAtOffset(text, i + 2);
  assert.equal(hit.word, "the");
  assert.equal(text.slice(hit.start, hit.end), "the");
});
test("kontraksi dan tanda hubung dipertahankan; apostrof posesif di akhir dibuang", () => {
  assert.equal(w.wordAtOffset(text, text.indexOf("don't") + 3).word, "don't");
  assert.equal(w.wordAtOffset(text, text.indexOf("well-known") + 6).word, "well-known");
  assert.equal(w.wordAtOffset(text, text.indexOf("Dogs'") + 2).word, "Dogs");
  assert.equal(w.wordAtOffset("it’s fine", 2).word, "it’s"); // apostrof melengkung
});
test("titik di antara dua spasi, di luar teks, atau teks kosong → null", () => {
  assert.equal(w.wordAtOffset("foo  bar", 4), null);
  assert.equal(w.wordAtOffset("foo bar", 99), null);
  assert.equal(w.wordAtOffset("foo bar", -1), null);
  assert.equal(w.wordAtOffset("", 0), null);
  assert.equal(w.wordAtOffset("   ", 1), null);
  assert.equal(w.wordAtOffset("...", 1), null);
});
test("kata Unicode (é, ñ) dan angka dikenali; token terlalu panjang ditolak", () => {
  assert.equal(w.wordAtOffset("un café bien", 5).word, "café");
  assert.equal(w.wordAtOffset("chapter 12 ends", 10).word, "12");
  assert.equal(w.wordAtOffset("a".repeat(80), 10), null);
});
test("cleanPhrase dan phraseFromSelection: 1–5 kata satu baris", () => {
  assert.equal(w.cleanPhrase('  "the woman,"  '), "the woman");
  assert.equal(w.cleanPhrase("_the_"), "the");
  assert.equal(w.cleanPhrase("don't!"), "don't");
  assert.equal(w.phraseFromSelection("eclipses"), "eclipses");
  assert.equal(w.phraseFromSelection("a single man in possession"), "a single man in possession");
  assert.equal(w.phraseFromSelection("one two three four five six"), null);
  assert.equal(w.phraseFromSelection("baris satu\nbaris dua"), null);
  assert.equal(w.phraseFromSelection("  ,. "), null);
  assert.equal(w.phraseFromSelection("x".repeat(130)), null);
});
test("isTap: ≤10 px dan ≤500 ms; gulir, tekan lama, atau tanpa pointerdown bukan ketukan", () => {
  const down = { x: 100, y: 100, t: 1000 };
  assert.ok(t.isTap(down, { x: 103, y: 104, t: 1120 }));
  assert.ok(t.isTap(down, { x: 100, y: 110, t: 1500 })); // tepat di batas
  assert.ok(!t.isTap(down, { x: 100, y: 111, t: 1100 })); // 11 px
  assert.ok(!t.isTap(down, { x: 100, y: 100, t: 1501 })); // 501 ms
  assert.ok(!t.isTap(down, { x: 100, y: 240, t: 1100 })); // gulir
  assert.ok(!t.isTap(null, { x: 0, y: 0, t: 0 }));
  assert.ok(!t.isTap(down, { x: 100, y: 100, t: 900 }));
});
test("isInteractiveTarget memakai selector: tautan, tombol, role=button (tooltip idiom), data-no-lookup", () => {
  const mk = (match: boolean) => ({ closest: (sel: string) => (match && sel === t.INTERACTIVE_SELECTOR ? {} : null) });
  assert.ok(t.isInteractiveTarget(mk(true) as never));
  assert.ok(!t.isInteractiveTarget(mk(false) as never));
  assert.ok(!t.isInteractiveTarget(null));
  for (const part of ["a,", "button", "input", "textarea", '[role="button"]', "[data-no-lookup]", "summary"]) assert.ok(t.INTERACTIVE_SELECTOR.includes(part), part);
});
test("konstanta sesuai spek: 10 px, 500 ms, debounce seleksi 400 ms", () => {
  assert.equal(t.TAP_MAX_MOVE_PX, 10);
  assert.equal(t.TAP_MAX_MS, 500);
  assert.equal(t.SELECTION_DEBOUNCE_MS, 400);
});
test("petunjuk ketuk kata: sekali per perangkat, bisa direset, penyimpanan rusak tidak melempar galat", () => {
  const mem = new Map<string, string>();
  const st = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
  assert.equal(h.tapWordHintSeen(st), false);
  h.markTapWordHintSeen(st);
  assert.equal(h.tapWordHintSeen(st), true);
  h.resetTapWordHint(st);
  assert.equal(h.tapWordHintSeen(st), false);
  const broken = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); }, removeItem: () => { throw new Error("blocked"); } };
  assert.equal(h.tapWordHintSeen(broken), true);
  assert.doesNotThrow(() => { h.markTapWordHintSeen(broken); h.resetTapWordHint(broken); });
  assert.equal(h.TAP_WORD_HINT_TEXT, "Ketuk kata untuk melihat artinya");
});

console.log(`\n${passed} uji lulus`);
