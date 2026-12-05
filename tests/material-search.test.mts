// Uji lib/material-search.ts dan route /api/materi/search (K18). Jalankan:
//   node --no-warnings tests/material-search.test.mts <path-repo>
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repo = path.resolve(process.argv[2] ?? ".");
const ms = await import(pathToFileURL(path.join(repo, "lib/material-search.ts")).href);

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

test("cleanMaterialQuery: 2-80 karakter, spasi dirapikan, selain itu null", () => {
  assert.equal(ms.cleanMaterialQuery("  in   on  "), "in on");
  assert.equal(ms.cleanMaterialQuery("a"), null);
  assert.equal(ms.cleanMaterialQuery(""), null);
  assert.equal(ms.cleanMaterialQuery("x".repeat(81)), null);
  assert.equal(ms.cleanMaterialQuery("x".repeat(80)), "x".repeat(80));
  assert.equal(ms.cleanMaterialQuery(42), null);
  assert.equal(ms.cleanMaterialQuery(null), null);
});

test("escapeLike melindungi % _ dan \\ agar dicari apa adanya", () => {
  assert.equal(ms.escapeLike("50%_x"), "50\\%\\_x");
  assert.equal(ms.escapeLike("a\\b"), "a\\\\b");
  assert.equal(ms.escapeLike("biasa"), "biasa");
});

test("snippetAround: cuplikan sekitar kata kunci, tidak peka huruf besar, penanda markup dibuang", () => {
  const text = "Awal teks yang cukup panjang. ## Kenapa ini penting\nKata {{preposition|Kata depan.}} memilih ukuran. Akhir teks yang juga cukup panjang untuk dipotong di sini.";
  const s = ms.snippetAround(text, "PREPOSITION", 20);
  assert.match(s, /preposition/);
  assert.ok(!s.includes("{{") && !s.includes("##"));
  assert.ok(s.startsWith("…"));
  assert.equal(ms.snippetAround("pendek", "tidakada"), "pendek");
  assert.equal(ms.snippetAround("", "x"), "");
});

const units = [
  { slug: "tempat", title: "Tempat & waktu", cefr_level: "A1", intro_id: "Belajar in, on, at.", steps: [{ type: "vocab", items: [{ word: "station", meaning_id: "stasiun" }] }] },
  { slug: "salam", title: "Salam", cefr_level: "A0", intro_id: "Menyapa orang.", steps: [{ type: "read", content: "Hello, my name is Ana." }] },
];

test("matchUnits: cocok di judul, pengantar, dan isi langkah (kata, bacaan); tidak peka huruf besar", () => {
  assert.deepEqual(ms.matchUnits(units, "tempat").map((h: { href: string }) => h.href), ["/kursus/tempat"]);
  assert.equal(ms.matchUnits(units, "STATION")[0].inTitle, false);
  assert.equal(ms.matchUnits(units, "stasiun").length, 1);
  assert.deepEqual(ms.matchUnits(units, "ana").map((h: { href: string }) => h.href), ["/kursus/salam"]);
  assert.equal(ms.matchUnits(units, "tidak ada kata ini").length, 0);
  const hit = ms.matchUnits(units, "tempat", (s: string) => (s === "tempat" ? "A1.3" : undefined))[0];
  assert.equal(hit.code, "A1.3");
  assert.equal(hit.where, "Kursus Dasar · A1");
  assert.equal(hit.kind, "unit");
});

test("rankHits: judul cocok lebih dulu, urutan asal dipertahankan, dibatasi limit", () => {
  const mk = (title: string, inTitle: boolean) => ({ kind: "lesson", title, href: `/${title}`, where: "x", snippet: "", inTitle });
  const ranked = ms.rankHits([mk("a", false), mk("b", true), mk("c", false), mk("d", true)], 3);
  assert.deepEqual(ranked.map((h: { title: string }) => h.title), ["b", "d", "a"]);
});

test("route /api/materi/search: wajib login, batas panjang, flag Kursus/Modul, tanpa AI", () => {
  const src = fs.readFileSync(path.join(repo, "app/api/materi/search/route.ts"), "utf8");
  assert.match(src, /requireUser\(\)/);
  assert.ok(src.indexOf("requireUser()") < src.indexOf("cleanMaterialQuery("), "login dicek sebelum membaca masukan");
  assert.match(src, /status: 400/);
  assert.match(src, /getCourseAccess/);
  assert.match(src, /getStudyAccess/);
  assert.match(src, /escapeLike\(q\)/);
  assert.ok(!/runAI\(/.test(src), "pencarian materi tidak memakai AI");
  // proxy menolak /api/* tanpa login (401) dan route ini tidak termasuk daftar publik
  const proxy = fs.readFileSync(path.join(repo, "proxy.ts"), "utf8");
  assert.match(proxy, /status: 401/);
  assert.ok(!/PUBLIC_API_ROUTES = \[[^\]]*materi/.test(proxy));
});

test("Ctrl+K: mode 'Cari di materi' terpasang (tab, Tab, tombol Peta Belajar)", () => {
  const fsrc = fs.readFileSync(path.join(repo, "components/FeatureSearch.tsx"), "utf8");
  assert.match(fsrc, /Cari di materi/);
  assert.match(fsrc, /\/api\/materi\/search/);
  assert.match(fsrc, /e\.key === "Tab"/);
  const btn = fs.readFileSync(path.join(repo, "components/belajar/MaterialSearchButton.tsx"), "utf8");
  assert.match(btn, /openFeatureSearch\("materi"\)/);
});

console.log(`\n${passed} lulus, 0 gagal`);
