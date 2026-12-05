// Uji tampilan Idiom kurasi (spek 14, A4 K0-B). Jalankan:
//   node --no-warnings tests/idioms-view.test.mts <path-repo>
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repo = path.resolve(process.argv[2] ?? ".");
const v = await import(pathToFileURL(path.join(repo, "lib/idioms-view.ts")).href);
const hub = await import(pathToFileURL(path.join(repo, "lib/vocab-hub.ts")).href);
const read = (p: string) => fs.readFileSync(path.join(repo, p), "utf8");

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

const rows = [
  { id: "1", user_id: null, idiom: "in a hurry", meaning: "rushing because you have little time", meaning_id: "terburu-buru", example_sentence: "I can't stop to chat, I'm in a hurry.", cefr_level: "A2", level_basis: "perkiraan", register: "netral", status: "published", sources: [{ judul: "Cambridge Dictionary: in a hurry", url: "https://dictionary.cambridge.org/dictionary/english/in-a-hurry" }, { judul: "Oxford Learner's Dictionaries: in a hurry", url: "https://www.oxfordlearnersdictionaries.com/definition/english/hurry_2" }, { judul: "Jahat", url: "javascript:alert(1)" }, { judul: "Rusak", url: "bukan url" }, { judul: "Http", url: "http://example.com/x" }] },
  { id: "2", user_id: null, idiom: "break the ice", meaning: "to start a conversation", meaning_id: "mencairkan suasana", example_sentence: "A joke broke the ice.", cefr_level: "B2", level_basis: "EVP", register: "informal", status: "published", sources: [] },
  { id: "3", user_id: null, idiom: "draf", meaning: "x", cefr_level: "B1", status: "draft" },
  { id: "4", user_id: "u1", idiom: "bite the bullet", meaning: "face it", status: "published" },
  { id: "5", user_id: null, idiom: "a piece of cake", meaning: "very easy", meaning_id: "gampang sekali", cefr_level: "B1", level_basis: "perkiraan", status: "published" },
];

test("splitIdioms: kurasi = tanpa pemilik dan terbit (urut abjad); idiom milikku terpisah; draf tidak tampil", () => {
  const { curated, mine } = v.splitIdioms(rows);
  assert.deepEqual(curated.map((r: { idiom: string }) => r.idiom), ["a piece of cake", "break the ice", "in a hurry"]);
  assert.deepEqual(mine.map((r: { idiom: string }) => r.idiom), ["bite the bullet"]);
  assert.equal(v.countIdioms(rows), 4, "hitungan = kurasi + milikku");
});

test("filterCurated: level, kata kunci di idiom/arti Indonesia/arti Inggris/contoh, semua kata harus cocok, tanpa peka huruf besar dan aksen", () => {
  const { curated } = v.splitIdioms(rows);
  assert.deepEqual(v.filterCurated(curated, { level: "B1" }).map((r: { id: string }) => r.id), ["5"]);
  assert.deepEqual(v.filterCurated(curated, { q: "TERBURU" }).map((r: { id: string }) => r.id), ["1"]);
  assert.deepEqual(v.filterCurated(curated, { q: "conversation" }).map((r: { id: string }) => r.id), ["2"]);
  assert.deepEqual(v.filterCurated(curated, { q: "joke ice" }).map((r: { id: string }) => r.id), ["2"]);
  assert.deepEqual(v.filterCurated(curated, { q: "joke hurry" }), []);
  assert.deepEqual(v.filterCurated(curated, { level: "A2", q: "ice" }), []);
  assert.equal(v.filterCurated(curated, {}).length, 3);
});

test("levelsPresent hanya level yang ada, berurutan; levelLabel menandai perkiraan", () => {
  const { curated } = v.splitIdioms(rows);
  assert.deepEqual(v.levelsPresent(curated), ["A2", "B1", "B2"]);
  assert.equal(v.levelLabel({ cefr_level: "A2", level_basis: "perkiraan" }), "A2 (perkiraan)");
  assert.equal(v.levelLabel({ cefr_level: "B2", level_basis: "EVP" }), "B2");
  assert.equal(v.levelLabel({ cefr_level: null, level_basis: null }), null);
  assert.equal(v.registerLabel("netral"), "Netral");
  assert.equal(v.registerLabel("aneh"), null);
});

test("sourceLinks: hanya https yang sah, nama kamus singkat, tanpa duplikat; javascript:/http/rusak dibuang", () => {
  const links = v.sourceLinks(rows[0]);
  assert.deepEqual(links, [
    { name: "Cambridge Dictionary", url: "https://dictionary.cambridge.org/dictionary/english/in-a-hurry" },
    { name: "Oxford Learner's Dictionaries", url: "https://www.oxfordlearnersdictionaries.com/definition/english/hurry_2" },
  ]);
  assert.deepEqual(v.sourceLinks({ sources: null }), []);
  assert.equal(v.sourceLinks({ sources: [{ url: "https://www.example.com/a" }] })[0].name, "example.com");
});

test("Kata: kartu Idiom menampilkan jumlah (kurasi + milikku) dan menghapus 'sedang disiapkan' bila ada data", () => {
  const find = (h: { cards: { key: string; count?: number; description: string; href: string | null }[] }) => h.cards.find((c) => c.key === "idiom")!;
  const some = find(hub.buildVocabHub({ saved: 1, due: 0, idioms: 154 }));
  assert.equal(some.count, 154);
  assert.ok(!/disiapkan/.test(some.description));
  assert.equal(some.href, "/idioms");
  assert.match(find(hub.buildVocabHub({ saved: 1, due: 0, idioms: 0 })).description, /sedang disiapkan/);
});

test("halaman /idioms: dua bagian, saring level + cari, Simpan ke Kata, tautan sumber aman, idiom milikku tetap; tanpa kapital renggang", () => {
  const page = read("app/(dashboard)/idioms/page.tsx");
  assert.match(page, /Daftar idiom/);
  assert.match(page, /Idiom milikku/);
  assert.match(page, /aria-label="Saring level"/);
  assert.match(page, /type="search"/);
  assert.match(page, /Simpan ke Kata/);
  assert.match(page, /contextSource: "Idiom"/);
  assert.match(page, /rel="noopener noreferrer"/);
  assert.match(page, /sedang disiapkan/, "keadaan kosong jujur bila kurasi kosong");
  assert.ok(!/uppercase[^"`]*tracking|tracking[^"`]*uppercase/.test(page));
  assert.ok(!/—/.test(page.split("\n").filter((l) => !l.trim().startsWith("//") && !l.trim().startsWith("*") && !l.trim().startsWith("/*")).join("\n")));
  assert.ok(!/\bSparkles\b/.test(page));
});

test("migrasi 0031 disalin apa adanya: kolom kurasi, indeks unik lower(idiom), policy baca kurasi untuk authenticated", () => {
  const sql = read("supabase/migrations/0031_idioms_fields.sql");
  for (const col of ["meaning_id", "cefr_level", "level_basis", "register", "sources", "status"]) assert.match(sql, new RegExp(`ADD COLUMN IF NOT EXISTS ${col}`));
  assert.match(sql, /idioms_curated_lower_idiom_key ON idioms \(lower\(idiom\)\) WHERE user_id IS NULL/);
  assert.match(sql, /FOR SELECT TO authenticated/);
  assert.match(sql, /user_id IS NULL AND status = 'published'/);
});

console.log(`\n${passed} lulus, 0 gagal`);
