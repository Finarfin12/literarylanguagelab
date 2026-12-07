// Uji lib/primary-nav.ts (U1, K1) dan pemasangannya di bilah bawah dan Sidebar. Jalankan:
//   node --no-warnings tests/primary-nav.test.mts <path-repo>
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repo = path.resolve(process.argv[2] ?? ".");
const nav = await import(pathToFileURL(path.join(repo, "lib/primary-nav.ts")).href);

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}
const read = (p: string) => fs.readFileSync(path.join(repo, p), "utf8");

test("U1: lima item berurutan Beranda · Belajar · Baca · Kata · Menu", () => {
  assert.deepEqual(nav.PRIMARY_NAV.map((i: { label: string }) => i.label), ["Beranda", "Belajar", "Baca", "Kata", "Menu"]);
  assert.deepEqual(nav.PRIMARY_NAV.map((i: { href: string }) => i.href), ["/dashboard", "/belajar", "/baca", "/kata", "/menu"]);
  assert.equal(nav.PRIMARY_DESTINATIONS.length, 4);
});

test("U1: path memetakan ke tujuan yang benar", () => {
  const cases: [string, string][] = [
    ["/dashboard", "beranda"],
    ["/read/abc", "baca"],
    ["/baca", "baca"],
    ["/gutenberg", "baca"],
    ["/gutenberg/123", "baca"],
    ["/vocabulary/review", "kata"],
    ["/vocabulary", "kata"],
    ["/review", "kata"],
    ["/kata", "kata"],
    ["/tools/a-z-dictionary", "menu"],
    ["/tools/a-z-dictionary?letter=z#words", "menu"],
    // Spek 12: Library teks, Grammar, dan Vocab Lab ada di Kata
    ["/library", "kata"],
    ["/library/add/ocr", "kata"],
    ["/kata/teks", "kata"],
    ["/kata/lab", "kata"],
    ["/kata/grammar", "kata"],
    ["/english-lab/grammar", "kata"],
    ["/english-lab/grammar/present-simple", "kata"],
    ["/english-lab/grammar-clinic", "kata"],
    ["/english-lab/flashcard", "kata"],
    ["/glossary", "kata"],
    ["/english-lab/placement-test", "belajar"],
    ["/belajar", "belajar"],
    ["/kursus/bunyi-huruf", "belajar"],
    ["/modul/membaca/pelajaran-1", "belajar"],
    ["/tools/x", "menu"],
    ["/tools", "menu"],
    ["/settings", "menu"],
    ["/profile", "menu"],
    ["/menu", "menu"],
    ["/lingowise", "menu"],
    ["/ruang/terjemah", "menu"],
  ];
  for (const [p, k] of cases) assert.equal(nav.activeNavKey(p), k, p);
});

test("pencocokan per segmen: '/reader' bukan '/read'; query dan hash diabaikan", () => {
  assert.equal(nav.pathMatches("/reader", "/read"), false);
  assert.equal(nav.pathMatches("/read", "/read"), true);
  assert.equal(nav.pathMatches("/read/x", "/read"), true);
  assert.equal(nav.activeNavKey("/reader/x"), "menu");
  assert.equal(nav.activeNavKey("/belajar?tur=1"), "belajar");
  assert.equal(nav.activeNavKey("/read/x#bab"), "baca");
});

test("setiap tujuan punya penanda sorotan tutorial yang unik", () => {
  const tours = nav.PRIMARY_NAV.map((i: { tour?: string }) => i.tour);
  assert.ok(tours.every(Boolean));
  assert.equal(new Set(tours).size, tours.length);
});

test("bilah bawah dan Sidebar memakai lib/primary-nav (satu sumber)", () => {
  assert.match(read("components/MobileBottomNav.tsx"), /PRIMARY_NAV/);
  assert.match(read("components/MobileBottomNav.tsx"), /activeNavKey/);
  const sb = read("components/Sidebar.tsx");
  assert.match(sb, /PRIMARY_DESTINATIONS/);
  for (const label of ["Terjemahkan", "Kotak alat", "Tanya Kala", "Komunitas", "Lainnya"]) assert.ok(sb.includes(label), label);
  assert.ok(sb.includes('data-tour="tanya-kala"'));
});

test("route tujuan utama ada", () => {
  for (const r of ["app/(dashboard)/belajar/page.tsx", "app/(dashboard)/kata/page.tsx", "app/(dashboard)/menu/page.tsx", "app/(dashboard)/dashboard/page.tsx"]) {
    assert.ok(fs.existsSync(path.join(repo, r)), r);
  }
});

console.log(`\n${passed} lulus, 0 gagal`);
