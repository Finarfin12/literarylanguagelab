// Uji lib/vocab-hub.ts (K10): kartu hub Kata. Jalankan:
//   node --no-warnings tests/vocab-hub.test.mts <path-repo>
import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs";
import { pathToFileURL } from "node:url";

const repo = path.resolve(process.argv[2] ?? ".");
const hub = await import(pathToFileURL(path.join(repo, "lib/vocab-hub.ts")).href);

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}
type Card = { key: string; href: string | null; count?: number; badge?: string };

test("S6 daftar ringkas: Tersimpan, Kosakata Inti, Idiom, Kamus, lalu Vocab Lab 'Segera' paling bawah; Review jadi blok fokus", () => {
  const h = hub.buildVocabHub({ saved: 12, due: 0 });
  assert.deepEqual(h.cards.map((c: Card) => c.key), ["tersimpan", "inti", "idiom", "kamus", "lab"]);
  assert.ok(!h.cards.some((c: Card) => c.key === "review"), "Review bukan baris daftar");
  const href = (k: string) => h.cards.find((c: Card) => c.key === k).href;
  assert.equal(href("tersimpan"), "/vocabulary");
  assert.equal(href("inti"), "/vocabulary/core");
  assert.equal(href("idiom"), "/idioms");
  assert.equal(href("kamus"), "/tools/a-z-dictionary");
  assert.equal(h.cards[h.cards.length - 1].key, "lab");
});

test("S6 blok fokus: ada kata jatuh tempo → angka + tombol 'Ulang N kata' ke /review", () => {
  const h = hub.buildVocabHub({ saved: 40, due: 7 });
  assert.equal(h.focus.cta, "Ulang 7 kata");
  assert.equal(h.focus.href, "/review");
  assert.equal(h.focus.headline, "7");
  assert.equal(h.focus.fallback, null);
  assert.equal(h.cards.find((c: Card) => c.key === "tersimpan").count, 40);
  assert.match(h.summary, /40 kata tersimpan, 7 sudah waktunya/);
});

test("S6 keadaan 0 jatuh tempo: 'Belum ada kata untuk diulang' + tautan ke Tersimpan (atau Kosakata Inti bila belum menyimpan)", () => {
  const calm = hub.buildVocabHub({ saved: 40, due: 0 });
  assert.equal(calm.focus.cta, null);
  assert.equal(calm.focus.headline, "Belum ada kata untuk diulang");
  assert.deepEqual(calm.focus.fallback, { label: "Lihat kata tersimpan", href: "/vocabulary" });
  assert.match(calm.summary, /tidak ada yang menunggu/);
  const empty = hub.buildVocabHub({ saved: 0, due: 0 });
  assert.deepEqual(empty.focus.fallback, { label: "Mulai dari Kosakata Inti", href: "/vocabulary/core" });
});

test("kosong: ajakan menyimpan kata; angka negatif atau rusak dibulatkan ke 0", () => {
  const h = hub.buildVocabHub({ saved: 0, due: 0 });
  assert.match(h.summary, /Belum ada kata tersimpan/);
  const weird = hub.buildVocabHub({ saved: -3, due: Number.NaN });
  assert.equal(weird.saved, 0);
  assert.equal(weird.due, 0);
});

test("Vocab Lab belum ada: kartu 'Segera' tanpa tautan (jujur soal kemampuan)", () => {
  const lab = hub.buildVocabHub({ saved: 1, due: 0 }).cards.find((c: Card) => c.key === "lab");
  assert.equal(lab.href, hub.VOCAB_LAB_HREF);
  if (hub.VOCAB_LAB_HREF === null) assert.equal(lab.badge, "Segera");
});

test("semua tautan kartu menunjuk route yang ada", () => {
  for (const c of hub.buildVocabHub({ saved: 1, due: 1 }).cards as Card[]) {
    if (!c.href) continue;
    const p = c.href.startsWith("/tools/")
      ? "lib/tools-config.ts"
      : `app/(dashboard)${c.href}/page.tsx`;
    assert.ok(fs.existsSync(path.join(repo, p)), `${c.key} -> ${p}`);
  }
});

console.log(`\n${passed} lulus, 0 gagal`);
