// Uji lib/kata-tabs.ts (spek 12, T7): tab Kata, pemetaan rute lama, pengelompokan grammar. Jalankan:
//   node --no-warnings tests/kata-tabs.test.mts <path-repo>
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repo = path.resolve(process.argv[2] ?? ".");
const k = await import(pathToFileURL(path.join(repo, "lib/kata-tabs.ts")).href);
const read = (p: string) => fs.readFileSync(path.join(repo, p), "utf8");

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

test("empat tab berurutan: Kata, Vocab Lab, Grammar, Teks, tiap tab punya rute yang ada", () => {
  assert.deepEqual(k.KATA_TABS.map((t: { label: string }) => t.label), ["Kata", "Vocab Lab", "Grammar", "Teks"]);
  for (const t of k.KATA_TABS) {
    const dir = t.href === "/kata" ? "app/(dashboard)/kata" : `app/(dashboard)${t.href}`;
    assert.ok(fs.existsSync(path.join(repo, dir, "page.tsx")), `${t.href} tanpa page.tsx`);
  }
});

test("S1 activeKataTab: cocok per segmen, bukan awalan teks", () => {
  assert.equal(k.activeKataTab("/kata"), "kata");
  assert.equal(k.activeKataTab("/kata/"), "kata");
  assert.equal(k.activeKataTab("/kata/lab"), "lab");
  assert.equal(k.activeKataTab("/kata/grammar?kelompok=pro"), "grammar");
  assert.equal(k.activeKataTab("/kata/teks"), "teks");
  assert.equal(k.activeKataTab("/kata/labirin"), null);
  assert.equal(k.activeKataTab("/belajar"), null);
});

test("S5 semua rute lama terpetakan ke lokasi baru dan halaman lamanya memanggil redirect", () => {
  assert.deepEqual(Object.keys(k.LEGACY_REDIRECTS).sort(), ["/english-lab/flashcard", "/english-lab/grammar", "/gutenberg", "/library"]);
  for (const [old, target] of Object.entries(k.LEGACY_REDIRECTS) as [string, string][]) {
    const page = read(`app/(dashboard)${old}/page.tsx`);
    assert.match(page, /redirect\(/, `${old} harus redirect`);
    assert.ok(page.includes(target) || page.includes("legacyRedirectTarget"), `${old} harus menuju ${target}`);
    const dest = `app/(dashboard)${target}/page.tsx`;
    assert.ok(fs.existsSync(path.join(repo, dest)), `tujuan ${target} tidak ada`);
  }
});

test("legacyRedirectTarget menyalin query (?q= dan ?level= pada /library) dan mengabaikan rute tak dikenal", () => {
  assert.equal(k.legacyRedirectTarget("/library"), "/kata/teks");
  assert.equal(k.legacyRedirectTarget("/library", { q: "austen", level: "B1" }), "/kata/teks?q=austen&level=B1");
  assert.equal(k.legacyRedirectTarget("/library", { level: undefined }), "/kata/teks");
  assert.equal(k.legacyRedirectTarget("/english-lab/flashcard"), "/kata/lab");
  assert.equal(k.legacyRedirectTarget("/tools"), null);
});

test("S2 grammarGroupOf: A1-A2 dasar, B1-B2 intermediate, C1-C2 pro, tak dikenal null", () => {
  assert.equal(k.grammarGroupOf("A1"), "dasar");
  assert.equal(k.grammarGroupOf("a2"), "dasar");
  assert.equal(k.grammarGroupOf("B1"), "intermediate");
  assert.equal(k.grammarGroupOf("B2"), "intermediate");
  assert.equal(k.grammarGroupOf("C1"), "pro");
  assert.equal(k.grammarGroupOf("C2"), "pro");
  assert.equal(k.grammarGroupOf(null), null);
  assert.equal(k.grammarGroupOf("Z9"), null);
});

test("S2 komposisi produksi (A1 8, A2 7, B1 5, B2 0, C1 3): 15 dasar, 5 intermediate, 3 pro, urutan terjaga", () => {
  const mk = (level: string, n: number) => Array.from({ length: n }, (_, i) => ({ cefr_level: level, slug: `${level}-${i}` }));
  const topics = [...mk("A1", 8), ...mk("A2", 7), ...mk("B1", 5), ...mk("C1", 3)];
  const g = k.groupGrammarTopics(topics);
  assert.deepEqual(g.map((x: { group: { key: string }; topics: unknown[] }) => [x.group.key, x.topics.length]), [["dasar", 15], ["intermediate", 5], ["pro", 3]]);
  assert.equal(g[0].topics[0].slug, "A1-0");
  assert.equal(g[0].topics[14].slug, "A2-6");
});

test("S2 kelompok kosong tidak muncul; level tak dikenal tetap bisa dibuka lewat Grammar Dasar", () => {
  const only = k.groupGrammarTopics([{ cefr_level: "C1" }]);
  assert.deepEqual(only.map((x: { group: { key: string } }) => x.group.key), ["pro"]);
  assert.deepEqual(k.groupGrammarTopics([]), []);
  const odd = k.groupGrammarTopics([{ cefr_level: null }, { cefr_level: "B1" }]);
  assert.deepEqual(odd.map((x: { group: { key: string }; topics: unknown[] }) => [x.group.key, x.topics.length]), [["dasar", 1], ["intermediate", 1]]);
});

test("Alat kata: tujuh alat, semua rutenya ada di aplikasi", () => {
  assert.deepEqual(
    k.KATA_TOOLS.map((t: { name: string }) => t.name),
    ["Literary Synonyms", "Nuance Detector", "Lexicon Search", "Slang Decoder", "Untranslatables", "Time Traveler", "Semantic Map"],
  );
  const toolsCfg = read("lib/tools-config.ts");
  for (const t of k.KATA_TOOLS as { path: string }[]) {
    if (t.path.startsWith("/tools/")) assert.ok(toolsCfg.includes(`id: "${t.path.slice("/tools/".length)}"`) || fs.existsSync(path.join(repo, `app/(dashboard)${t.path}/page.tsx`)), `${t.path} bukan alat terdaftar atau halaman`);
    else assert.ok(fs.existsSync(path.join(repo, `app/(dashboard)${t.path}/page.tsx`)), `${t.path} tidak ada`);
  }
});

test("S6 tab bar aksesibel: nav berlabel, aria-current, target sentuh 44 px", () => {
  const ui = read("components/kata/KataTabs.tsx");
  assert.match(ui, /aria-label="Bagian Kata"/);
  assert.match(ui, /aria-current/);
  assert.match(ui, /min-h-\[44px\]/);
});

console.log(`\n${passed} lulus, 0 gagal`);
