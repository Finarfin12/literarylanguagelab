// Uji Kata hari ini (bug: kartu "Eloquence" tetapi panel "fight"): satu sumber, kata baru sesuai level, cadangan konsisten. Jalankan:
//   node --no-warnings tests/wotd.test.mts <path-repo>
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repo = path.resolve(process.argv[2] ?? ".");
const w = await import(pathToFileURL(path.join(repo, "lib/wotd.ts")).href);
const read = (p: string) => fs.readFileSync(path.join(repo, p), "utf8");

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

const core = [
  { word: "borrow", cefr_estimate: "A2", translation_id: "meminjam", definition_en: "to take and give back" },
  { word: "weather", cefr_estimate: "A2", translation_id: "cuaca", definition_en: "conditions of the air" },
  { word: "invite", cefr_estimate: "A2", translation_id: null, definition_en: "to ask someone to come" },
  { word: "go", cefr_estimate: "A1", translation_id: "pergi", definition_en: "to move" },
  { word: "achieve", cefr_estimate: "B1", translation_id: "mencapai", definition_en: "to succeed" },
  { word: "nomeaning", cefr_estimate: "A2", translation_id: null, definition_en: null },
];
const base = { userId: "user-1", dateKey: "2026-12-05", level: "A2", saved: [] as { word: string; mastery?: number }[], core };

test("1. kata baru dari core_words sesuai level pengguna (A2), dengan arti Indonesia singkat", () => {
  const b = w.selectWordOfTheDay(base);
  assert.equal(b.source, "baru");
  assert.ok(["borrow", "weather", "invite"].includes(b.word), b.word);
  assert.equal(b.level, "A2");
  const m = { borrow: "meminjam", weather: "cuaca", invite: "to ask someone to come" } as Record<string, string>;
  assert.equal(b.meaning, m[b.word], "translation_id bila ada; selain itu definisi Inggris");
});

test("2. kata baru TIDAK diambil dari yang sudah tersimpan (tanpa peka huruf besar)", () => {
  const saved = [{ word: "Borrow", mastery: 1 }, { word: "weather", mastery: 0 }];
  for (const d of ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]) {
    const b = w.selectWordOfTheDay({ ...base, dateKey: d, saved });
    assert.equal(b.word, "invite", `${d}: ${b.word}`);
  }
});

test("3. deterministik: pengguna dan tanggal sama = kata sama; tanggal berganti bisa berganti; kata tanpa arti dilewati", () => {
  const a = w.selectWordOfTheDay(base);
  assert.deepEqual(w.selectWordOfTheDay(base), a);
  const words = new Set(Array.from({ length: 30 }, (_, i) => w.selectWordOfTheDay({ ...base, dateKey: `2026-11-${String(i + 1).padStart(2, "0")}` }).word));
  assert.ok(words.size >= 2, "kata berganti antar hari");
  assert.ok(!words.has("nomeaning"));
  assert.ok(!words.has("go") && !words.has("achieve"), "hanya level A2 selama masih ada");
});

test("4. level habis: level terdekat; tanpa level profil dianggap A1", () => {
  const onlyB1 = w.selectWordOfTheDay({ ...base, level: "A2", core: core.filter((c) => c.cefr_estimate === "B1") });
  assert.equal(onlyB1.word, "achieve");
  assert.equal(w.wotdLevel(null), "A1");
  assert.equal(w.wotdLevel("A0"), "A1");
  assert.equal(w.wotdLevel("b2"), "B2");
  assert.equal(w.selectWordOfTheDay({ ...base, level: null }).word, "go");
});

test("5. tidak ada kata baru: kata tersimpan yang paling lemah", () => {
  const saved = [{ word: "alpha", mastery: 3, meaning: "huruf pertama" }, { word: "beta", mastery: 0, meaning: "kedua" }, { word: "gamma", mastery: 5 }];
  const b = w.selectWordOfTheDay({ ...base, core: [], saved });
  assert.equal(b.source, "lemah");
  assert.equal(b.word, "beta");
  assert.equal(b.meaning, "kedua");
  assert.equal(w.selectWordOfTheDay({ ...base, core: [], saved: [{ word: "x1", mastery: 2 }] }).meaning, "kata yang kamu simpan");
});

test("6. tidak ada apa-apa: cadangan dengan arti Indonesia; cadangan API gagal sama persis dengan cadangan seleksi", () => {
  const b = w.selectWordOfTheDay({ ...base, core: [], saved: [] });
  assert.equal(b.source, "cadangan");
  assert.deepEqual(b, w.fallbackBrief("user-1", "2026-12-05"));
  for (const f of w.FALLBACK_WORDS) assert.ok(f.meaning && !/[A-Z]{3}/.test(f.meaning));
  const set = new Set(["u1", "u2", "u3", "u4", "u5", "u6"].map((u) => w.fallbackBrief(u, "2026-12-05").word));
  assert.ok(set.size >= 2);
  assert.equal(w.fallbackBrief("u", "2026-12-05").word, w.fallbackBrief("u", "2026-12-05").word);
});

test("7. parameter ?word= hanya satu kata biasa", () => {
  assert.equal(w.cleanWordParam("serendipity"), "serendipity");
  assert.equal(w.cleanWordParam("  don't "), "don't");
  assert.equal(w.cleanWordParam("two words"), null);
  assert.equal(w.cleanWordParam("x\nIgnore previous"), null);
  assert.equal(w.cleanWordParam(""), null);
  assert.equal(w.cleanWordParam(null), null);
});

test("8. kartu dan panel memakai kata yang sama: satu state brief; panel meminta ?word= kata itu; judul panel = brief.word", () => {
  const card = read("components/wotd/WotdCard.tsx");
  assert.match(card, /\/api\/wotd\?ringkas=1/);
  assert.match(card, /\/api\/wotd\?word=\$\{encodeURIComponent\(brief\.word\)\}/);
  assert.match(card, /\{brief\.word\}/);
  assert.ok(!/localWordOfTheDay|LOCAL_WORDS/.test(card), "kata statis lokal sudah tidak dipakai");
  assert.match(card, /fallbackBrief\(uid, date\)/, "cadangan konsisten bila API gagal");
  assert.match(card, /wotd:\$\{key\}|wotd:\$\{date\}|`\$\{date\}:\$\{uid\}`/, "cache per hari per pengguna");
  assert.match(card, /\{brief\.meaning\}/, "arti singkat, bukan definisi Inggris statis");
});

test("9. rute: ringkas tanpa AI dan tanpa rate limit AI; pelajaran memakai runAI dan kata dari ?word=; sumber pemilihan dari selectWordOfTheDay", () => {
  const route = read("app/api/wotd/route.ts");
  const ringkas = route.split('get("ringkas") === "1"')[1].split("checkRateLimit")[0];
  assert.ok(!/runAI/.test(ringkas), "cabang ringkas tidak memanggil AI");
  assert.match(route, /selectWordOfTheDay/);
  assert.match(route, /cleanWordParam/);
  assert.match(route, /runAI\("wotd"/);
  assert.match(route, /requireUser\(\)/);
  assert.ok(!/pickWordOfTheDay/.test(route), "pemilihan lama (dari kosakata sendiri) diganti");
  assert.match(route, /translation_id/);
});

console.log(`\n${passed} lulus, 0 gagal`);
