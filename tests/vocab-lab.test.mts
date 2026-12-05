// Uji Vocab Lab (spek 12, T8; V1-V8): pemilihan, format, pengecoh, penilaian, hasil + SRS, kode rute/komponen. Jalankan:
//   node --no-warnings tests/vocab-lab.test.mts <path-repo>
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repo = path.resolve(process.argv[2] ?? ".");
const lab = await import(pathToFileURL(path.join(repo, "lib/vocab-lab.ts")).href);
const srs = await import(pathToFileURL(path.join(repo, "lib/srs-review.ts")).href);
const sm2 = await import(pathToFileURL(path.join(repo, "lib/spaced-repetition.ts")).href);
const read = (p: string) => fs.readFileSync(path.join(repo, p), "utf8");

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

const NOW = new Date("2026-12-05T10:00:00Z");
const day = (n: number) => new Date(NOW.getTime() + n * 86400000).toISOString();
let counter = 0;
function w(over: Record<string, unknown> = {}) {
  counter++;
  return {
    key: `v:${counter}`,
    vocabId: `00000000-0000-4000-8000-${String(counter).padStart(12, "0")}`,
    word: `word${counter}`,
    meaning: `arti ${counter}`,
    lang: "id",
    example: null,
    pos: "noun",
    level: "A1",
    source: "tersimpan",
    mastery: 0,
    repetition: 0,
    interval: 0,
    efactor: 2.5,
    dueAt: day(5),
    ...over,
  };
}
function coreWord(word: string, level = "A1", over: Record<string, unknown> = {}) {
  return w({ key: `c:${word}`, vocabId: null, word, meaning: `arti ${word}`, source: "inti", level, dueAt: null, ...over });
}
type W = ReturnType<typeof w>;

test("V1 tersimpan: jatuh tempo dulu (yang paling lama menunggu di depan), lalu yang lemah", () => {
  const due2 = w({ word: "due-late", dueAt: day(-1), mastery: 3 });
  const due1 = w({ word: "due-early", dueAt: day(-9), mastery: 4 });
  const weak = w({ word: "weak", mastery: 0, dueAt: day(4) });
  const strong = w({ word: "strong", mastery: 4, dueAt: day(30) });
  const sel = lab.selectWords({ source: "tersimpan", saved: [strong, weak, due2, due1], core: [], now: NOW, size: 4 });
  assert.deepEqual(sel.words.map((x: W) => x.word), ["due-early", "due-late", "weak", "strong"]);
  assert.equal(sel.filledFromCore, 0);
});

test("V1 tersimpan kurang dari 10: sisa diisi dari Kosakata Inti dan jumlahnya dicatat", () => {
  const saved = [w({ word: "s1" }), w({ word: "s2" }), w({ word: "s3" })];
  const core = Array.from({ length: 20 }, (_, i) => coreWord(`core${i}`));
  const sel = lab.selectWords({ source: "tersimpan", saved, core, profileLevel: "A1", now: NOW, seed: 3 });
  assert.equal(sel.words.length, 10);
  assert.equal(sel.filledFromCore, 7);
  assert.deepEqual(sel.words.slice(0, 3).map((x: W) => x.word).sort(), ["s1", "s2", "s3"]);
  assert.ok(sel.words.slice(3).every((x: W) => x.source === "inti" && x.vocabId === null));
});

test("V1 Kosakata Inti sesuai level profil, tanpa kata yang sudah tersimpan atau dikuasai, tanpa duplikat", () => {
  const core = [
    ...Array.from({ length: 12 }, (_, i) => coreWord(`a2-${i}`, "A2")),
    ...Array.from({ length: 12 }, (_, i) => coreWord(`a1-${i}`, "A1")),
    coreWord("owned", "A2"),
    coreWord("mastered", "A2"),
  ];
  const saved = [w({ word: "owned", mastery: 1 }), w({ word: "mastered", mastery: 4 })];
  const sel = lab.selectWords({ source: "inti", saved, core, profileLevel: "A2", now: NOW, seed: 5 });
  assert.equal(sel.words.length, 10);
  assert.ok(sel.words.every((x: W) => x.level === "A2"));
  assert.ok(!sel.words.some((x: W) => ["owned", "mastered"].includes(x.word)));
  assert.equal(new Set(sel.words.map((x: W) => x.word)).size, 10);
  // deterministik bertaut seed
  const again = lab.selectWords({ source: "inti", saved, core, profileLevel: "A2", now: NOW, seed: 5 });
  assert.deepEqual(again.words.map((x: W) => x.word), sel.words.map((x: W) => x.word));
});

test("V1 level kosong: ambil level terdekat; tanpa profil dianggap A1", () => {
  assert.equal(lab.coreLevelFor(null), "A1");
  assert.equal(lab.coreLevelFor("A0"), "A1");
  assert.equal(lab.coreLevelFor("b2"), "B2");
  const core = Array.from({ length: 12 }, (_, i) => coreWord(`b1-${i}`, "B1"));
  const sel = lab.selectWords({ source: "inti", saved: [], core, profileLevel: "A2", now: NOW });
  assert.equal(sel.words.length, 10);
});

test("V3 tingkat dan pemilih format: baru -> kartu/pilihan, menengah -> pasangkan/isi, kuat -> ketik/dikte/terjemah", () => {
  assert.equal(lab.tierOf({ mastery: 0, repetition: 0 }), "baru");
  assert.equal(lab.tierOf({ mastery: 2, repetition: 2 }), "menengah");
  assert.equal(lab.tierOf({ mastery: 4, repetition: 5 }), "kuat");
  const ctx = { canSpeak: true, distractors: 3 };
  const withExample = { example: "She will search the room carefully." };
  const baru = w({ word: "search", mastery: 0, ...withExample });
  const mid = w({ word: "search", mastery: 2, ...withExample });
  const strong = w({ word: "search", mastery: 5, ...withExample });
  assert.deepEqual(lab.eligibleFormats(baru, ctx), ["kartu", "pilihan"]);
  assert.deepEqual(lab.eligibleFormats(mid, ctx), ["pasangkan", "isi"]);
  assert.deepEqual(lab.eligibleFormats(strong, ctx), ["ketik", "dikte", "terjemah"]);
});

test("V3 format menyesuaikan syarat: Dikte butuh suara, Isi dan Terjemahkan butuh kalimat contoh, Pilihan butuh 3 pengecoh", () => {
  const strongNoExample = w({ word: "search", mastery: 5, example: null });
  assert.deepEqual(lab.eligibleFormats(strongNoExample, { canSpeak: false, distractors: 3 }), ["ketik"]);
  const midNoExample = w({ word: "search", mastery: 2, example: null });
  assert.deepEqual(lab.eligibleFormats(midNoExample, { canSpeak: true, distractors: 3 }), ["pasangkan"]);
  assert.deepEqual(lab.eligibleFormats(midNoExample, { canSpeak: true, distractors: 1 }), []);
  assert.equal(lab.pickFormat(midNoExample, 0, { canSpeak: true, distractors: 1 }), "kartu", "tanpa syarat apa pun jatuh ke Kartu");
  assert.equal(lab.pickFormat(w({ mastery: 0 }), 0, { canSpeak: true, distractors: 0 }), "kartu");
});

test("V3 format bervariasi dalam satu sesi", () => {
  const ctx = { canSpeak: true, distractors: 3 };
  const words = Array.from({ length: 6 }, (_, i) => w({ word: "search", mastery: 5, example: "We search for it.", key: `s${i}` }));
  const fm = words.map((x: W, i: number) => lab.pickFormat(x, i, ctx));
  assert.ok(new Set(fm).size >= 3, fm.join(","));
  const fresh = Array.from({ length: 4 }, (_, i) => w({ mastery: 0, key: `n${i}` })).map((x: W, i: number) => lab.pickFormat(x, i, ctx));
  assert.deepEqual(fresh, ["kartu", "pilihan", "kartu", "pilihan"]);
});

test("V4 pengecoh: selevel dan sekelas kata diutamakan, bahasa arti sama, tanpa arti ganda, tanpa jawaban benar", () => {
  const target = { word: "run", meaning: "berlari", lang: "id", pos: "verb", level: "A1" };
  const pool = [
    { word: "run", meaning: "berlari", lang: "id", pos: "verb", level: "A1" },
    { word: "jog", meaning: "berlari", lang: "id", pos: "verb", level: "A1" },
    { word: "walk", meaning: "berjalan", lang: "id", pos: "verb", level: "A1" },
    { word: "walk2", meaning: "berjalan", lang: "id", pos: "verb", level: "A1" },
    { word: "table", meaning: "meja", lang: "id", pos: "noun", level: "A1" },
    { word: "sing", meaning: "bernyanyi", lang: "id", pos: "verb", level: "B1" },
    { word: "english", meaning: "to move fast on foot", lang: "en", pos: "verb", level: "A1" },
    { word: "swim", meaning: "berenang", lang: "id", pos: "verb", level: "A1" },
    { word: "jump", meaning: "melompat", lang: "id", pos: "verb", level: "A1" },
  ];
  const d = lab.pickDistractors(target, pool, 3, 9);
  assert.equal(d.length, 3);
  const meanings = d.map((x: { meaning: string }) => x.meaning);
  assert.equal(new Set(meanings).size, 3, "arti unik");
  assert.ok(!meanings.includes("berlari"), "bukan arti jawaban");
  assert.ok(d.every((x: { lang: string; word: string }) => x.lang === "id" && x.word !== "run"));
  assert.ok(!d.some((x: { word: string }) => x.word === "table" || x.word === "sing"), "verba A1 diutamakan");
  assert.deepEqual(lab.pickDistractors(target, pool, 3, 9), d, "deterministik");
  assert.deepEqual(lab.pickDistractors(target, [pool[0], pool[1]], 3, 1), [], "pool kurang: tidak mengarang");
});

test("makeCloze mengosongkan kata dan bentuknya (-s, -ed, -ing); null bila kata tak ada di kalimat", () => {
  assert.deepEqual(lab.makeCloze("She will search the room.", "search"), { text: "She will _____ the room.", answers: ["search"] });
  const inflected = lab.makeCloze("They searched everywhere.", "search");
  assert.equal(inflected.text, "They _____ everywhere.");
  assert.deepEqual(inflected.answers, ["search", "searched"]);
  assert.equal(lab.makeCloze("Nothing here.", "search"), null);
  assert.equal(lab.makeCloze(null, "search"), null);
  assert.equal(lab.makeCloze("a b c", "two words"), null);
  assert.equal(lab.makeCloze("Research matters.", "search"), null, "tidak memotong di tengah kata");
});

test("V2 gradeTyped: abaikan huruf besar, aksen, tanda baca; selisih satu huruf = hampir (dihitung salah)", () => {
  assert.equal(lab.gradeTyped("  Cafe ", "café"), "benar");
  assert.equal(lab.gradeTyped("search!", "search"), "benar");
  assert.equal(lab.gradeTyped("searhc", "search"), "salah");
  assert.equal(lab.gradeTyped("serch", "search"), "hampir");
  assert.equal(lab.gradeTyped("", "search"), "salah");
  assert.equal(lab.gradeTyped("searched", ["search", "searched"]), "benar");
  assert.equal(lab.gradeTyped("cat", "cut"), "salah", "kata pendek tidak diberi 'hampir'");
});

test("V2 gradeMeaning (Terjemahkan, longgar tanpa AI): normalisasi, alternatif arti, kata utuh; terlalu pendek ditolak", () => {
  assert.equal(lab.gradeMeaning("Mencari!", "mencari / menelusuri"), "benar");
  assert.equal(lab.gradeMeaning("menelusuri", "mencari / menelusuri"), "benar");
  assert.equal(lab.gradeMeaning("saya mencari kunci", "mencari"), "benar");
  assert.equal(lab.gradeMeaning("mencarii", "mencari"), "hampir");
  assert.equal(lab.gradeMeaning("m", "mencari"), "salah");
  assert.equal(lab.gradeMeaning("berlari", "mencari"), "salah");
  assert.equal(lab.gradeMeaning("cari", "mencari"), "salah", "bukan kata utuh dan bukan alternatif");
  assert.deepEqual(lab.meaningAlternatives("berbicara (formal); bercakap atau mengobrol"), ["berbicara", "bercakap", "mengobrol"]);
});

test("V2 planSession: setiap kata dilatih tepat sekali; Pasangkan memuat 3-4 kata dengan arti yang diacak", () => {
  const pool = Array.from({ length: 30 }, (_, i) => ({ word: `p${i}`, meaning: `arti-p${i}`, lang: "id", pos: "noun", level: "A1" }));
  const words: W[] = [
    ...Array.from({ length: 4 }, (_, i) => w({ word: `m${i}`, meaning: `arti-m${i}`, mastery: 2, example: null })),
    ...Array.from({ length: 3 }, (_, i) => w({ word: `n${i}`, meaning: `arti-n${i}`, mastery: 0 })),
    ...Array.from({ length: 3 }, (_, i) => w({ word: `k${i}`, meaning: `arti-k${i}`, mastery: 5, example: `We k${i} it.` })),
  ];
  const plan = lab.planSession(words, pool, { canSpeak: true, seed: 4 });
  const covered: string[] = [];
  for (const s of plan) {
    if (s.kind === "pasangkan") {
      assert.ok(s.words.length >= 3 && s.words.length <= 4);
      assert.deepEqual([...s.meanings].sort(), s.words.map((x: W) => x.meaning).sort());
      covered.push(...s.words.map((x: W) => x.word));
    } else covered.push(s.word.word);
  }
  assert.deepEqual(covered.sort(), words.map((x) => x.word).sort());
  const pilihan = plan.filter((s: { kind: string; format?: string }) => s.kind === "single" && s.format === "pilihan");
  for (const p of pilihan) {
    assert.equal(p.options.length, 4);
    assert.equal(new Set(p.options).size, 4, "pilihan unik");
    assert.ok(p.options.includes(p.word.meaning));
  }
  const formats = new Set(plan.map((s: { kind: string; format?: string }) => (s.kind === "pasangkan" ? "pasangkan" : s.format)));
  assert.ok(formats.size >= 4, [...formats].join(","));
});

test("V2 Pasangkan dengan sisa kurang dari 3 kata diturunkan ke Pilihan ganda atau Kartu (tidak ada kata hilang)", () => {
  const pool = Array.from({ length: 10 }, (_, i) => ({ word: `p${i}`, meaning: `arti-p${i}`, lang: "id", pos: "noun", level: "A1" }));
  const words: W[] = [w({ word: "x1", mastery: 2, example: null }), w({ word: "x2", mastery: 2, example: null })];
  const plan = lab.planSession(words, pool, { canSpeak: true, seed: 2 });
  assert.equal(plan.length, 2);
  assert.ok(plan.every((s: { kind: string; format?: string }) => s.kind === "single" && (s.format === "pilihan" || s.format === "kartu")));
  const emptyPool = lab.planSession(words, [], { canSpeak: true, seed: 2 });
  assert.ok(emptyPool.every((s: { format: string }) => s.format === "kartu"));
});

test("V5/V6 kualitas SM-2 per jawaban dan hasil sesi: kata inti tidak masuk SRS, yang salah terdaftar, jawaban ulang menggantikan", () => {
  assert.equal(lab.qualityFor("ketik", true), 5);
  assert.equal(lab.qualityFor("dikte", true), 5);
  assert.equal(lab.qualityFor("kartu", true), 4);
  assert.equal(lab.qualityFor("pilihan", true), 4);
  assert.equal(lab.qualityFor("ketik", false), 1);
  const rec = (key: string, vocabId: string | null, format: string, correct: boolean, source = "tersimpan") => ({ key, vocabId, word: key, meaning: `m-${key}`, example: null, format, correct, source });
  const records = [rec("a", "id-a", "kartu", true), rec("b", "id-b", "ketik", false), rec("c", null, "pilihan", false, "inti"), rec("d", null, "pilihan", true, "inti")];
  const r = lab.buildSessionResult(records);
  assert.equal(r.total, 4);
  assert.equal(r.correct, 2);
  assert.deepEqual(r.wrong.map((x: { key: string }) => x.key), ["b", "c"]);
  assert.deepEqual(r.srs, [{ vocabId: "id-a", quality: 4 }, { vocabId: "id-b", quality: 1 }]);
  assert.deepEqual(r.savable.map((x: { key: string }) => x.key), ["c", "d"], "kata inti yang salah di depan");
  const retried = lab.buildSessionResult([...records, rec("b", "id-b", "ketik", true)]);
  assert.equal(retried.correct, 3);
  assert.equal(retried.wrong.length, 1);
  assert.equal(lab.summaryLine({ total: 10, correct: 10 }), "Semua 10 kata benar.");
  assert.equal(lab.summaryLine({ total: 10, correct: 7 }), "7 dari 10 kata benar.");
});

test("V5 satu algoritma SRS: computeReviewUpdate = SM-2 + pengubah kesalahan, dan /api/review memakainya", () => {
  const ok = srs.computeReviewUpdate(5, { lastInterval: 6, lastRepetition: 2, lastEaseFactor: 2.5, errorModifier: 1, consecutiveCorrect: 0 });
  const ref = sm2.calculateSM2(5, 6, 2, 2.5);
  assert.equal(ok.interval, ref.interval);
  assert.equal(ok.repetition_count, ref.repetition);
  assert.equal(ok.efactor, ref.easeFactor);
  assert.equal(ok.consecutive_correct, 1);
  const bad = srs.computeReviewUpdate(1, { lastInterval: 6, lastRepetition: 2, lastEaseFactor: 2.5, errorModifier: 0.5, consecutiveCorrect: 2 });
  assert.equal(bad.repetition_count, 0);
  assert.equal(bad.interval, 1);
  assert.equal(bad.consecutive_correct, 0);
  const restore = srs.computeReviewUpdate(4, { lastInterval: 10, lastRepetition: 3, lastEaseFactor: 2.5, errorModifier: 0.6, consecutiveCorrect: 2 });
  assert.equal(restore.error_modifier, 1, "tiga benar berturut-turut mengembalikan pengubah");
  const halved = srs.computeReviewUpdate(4, { lastInterval: 10, lastRepetition: 3, lastEaseFactor: 2.5, errorModifier: 0.5, consecutiveCorrect: 0 });
  assert.equal(halved.interval, Math.max(1, Math.round(sm2.calculateSM2(4, 10, 3, 2.5).interval * 0.5)));
  assert.ok(read("app/api/review/route.ts").includes("computeReviewUpdate"), "/api/review memakai fungsi bersama");
  assert.ok(read("app/api/vocab-lab/route.ts").includes("computeReviewUpdate"), "/api/vocab-lab memakai fungsi yang sama");
  assert.ok(!/calculateSM2/.test(read("app/api/vocab-lab/route.ts")), "tidak ada algoritma kedua di Vocab Lab");
});

test("V8 tanpa AI dan tanpa migrasi baru; rute hanya untuk pengguna masuk, data milik sendiri, input dibatasi", () => {
  const route = read("app/api/vocab-lab/route.ts");
  assert.match(route, /requireUser\(\)/);
  assert.ok(!/runAI|guardAIRoute|callAI/.test(route), "Vocab Lab tidak memakai AI");
  assert.match(route, /\.eq\("user_id", user\.id\)/);
  assert.match(route, /MAX_RESULTS/);
  assert.match(route, /UUID\.test/);
  assert.ok(!fs.readdirSync(path.join(repo, "supabase/migrations")).some((f) => /vocab_lab/.test(f)), "tidak ada migrasi vocab_lab");
});

test("V1 Kosakata Inti memakai translation_id (arti Indonesia) dan kembali ke definition_en bila kolom belum ada", () => {
  const route = read("app/api/vocab-lab/route.ts");
  assert.match(route, /translation_id/);
  assert.match(route, /missingColumn/);
  assert.match(route, /42703/);
});

test("V7 keyboard, aria-live, target sentuh 44 px, tanpa streak/poin/konfeti", () => {
  const steps = read("components/vocab-lab/steps.tsx");
  assert.match(steps, /aria-live="polite"/);
  assert.match(steps, /keydown/);
  assert.match(steps, /e\.key === "1" \|\| e\.key === "2"/);
  assert.match(steps, /Number\(e\.key\)/);
  assert.match(steps, /min-h-\[48px\]/);
  const ui = read("components/vocab-lab/VocabLab.tsx");
  // Hanya kode: baris komentar tidak ikut diperiksa (komentar boleh menyebut "tanpa streak")
  const code = (t: string) => t.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
  for (const src of [code(steps), code(ui)]) {
    assert.ok(!/\bstreak\b|\bpoin\b|\bXP\b|konfeti|confetti|leaderboard/i.test(src), "tanpa elemen game");
    assert.ok(!/uppercase[^"`]*tracking|tracking[^"`]*uppercase/.test(src), "tanpa label kapital renggang");
    assert.ok(!/\bSparkles\b|\bArrowRight\b/.test(src));
    assert.ok(!/—/.test(src), "tanpa em dash");
    assert.ok(!/\b(opsional|default)\b/i.test(src.replace(/export default/g, "")));
  }
  assert.match(ui, /pose="merayakan"/);
  assert.match(ui, /Ulang yang salah/);
  assert.match(ui, /Simpan ke Kata/);
  assert.match(ui, /role="progressbar"/);
});

test("S3/V6 halaman Vocab Lab dan redirect Flashcard SRS", () => {
  const page = read("app/(dashboard)/kata/lab/page.tsx");
  assert.match(page, /KataTabs active="lab"/);
  assert.match(page, /<VocabLab /);
  const flash = read("app/(dashboard)/english-lab/flashcard/page.tsx");
  assert.match(flash, /redirect\(/);
  assert.match(flash, /\/english-lab\/flashcard/);
});

console.log(`\n${passed} lulus, 0 gagal`);
