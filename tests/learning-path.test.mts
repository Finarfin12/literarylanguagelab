// Uji lib/learning-path.ts (U2, U3; K2, K2a-K2c, K3). Jalankan:
//   node --no-warnings tests/learning-path.test.mts <path-repo>
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repo = path.resolve(process.argv[2] ?? ".");
const lp = await import(pathToFileURL(path.join(repo, "lib/learning-path.ts")).href);

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

// --- Data contoh (bukan data nyata): 2 unit A0, 3 unit A1, 2 unit A2; tahap Fondasi 2 mata pelajaran, Transisi 1 ---
const units = [
  { slug: "huruf", title: "Bunyi & huruf", cefr_level: "A0", sort_order: 1, ready_steps: 4, steps: [{ type: "vocab" }, { type: "exercise" }] },
  { slug: "salam", title: "Salam", cefr_level: "A0", sort_order: 2, ready_steps: 4, steps: [{ type: "vocab" }] },
  { slug: "angka", title: "Angka", cefr_level: "A1", sort_order: 3, ready_steps: 4, steps: [{ type: "grammar", topic_slug: "to-be", title: "To be" }, { type: "grammar", topic_slug: "to-be" }] },
  { slug: "rumah", title: "Rumah", cefr_level: "A1", sort_order: 4, ready_steps: 4, steps: [] },
  { slug: "tempat", title: "Tempat", cefr_level: "A1", sort_order: 5, ready_steps: 4, steps: [] },
  { slug: "kemarin", title: "Kemarin", cefr_level: "A2", sort_order: 6, ready_steps: 4, steps: [] },
  { slug: "rencana", title: "Rencana", cefr_level: "A2", sort_order: 7, ready_steps: 4, steps: [] },
];
const subjects = [
  { slug: "baca", stage: "fondasi", title: "Membaca cermat", sort_order: 1 },
  { slug: "tulis", stage: "fondasi", title: "Menulis kalimat", sort_order: 2 },
  { slug: "esai", stage: "transisi", title: "Membaca esai", sort_order: 3 },
];
const lessons = [
  { slug: "baca-1", subject_slug: "baca", sort_order: 1, tool_paths: ["/pasangan-bunyi", "/kesalahan-umum"] },
  { slug: "baca-2", subject_slug: "baca", sort_order: 2, tool_paths: ["/pasangan-bunyi", "/tools/pronunciation-clinic"] },
  { slug: "tulis-1", subject_slug: "tulis", sort_order: 1 },
  { slug: "esai-1", subject_slug: "esai", sort_order: 1 },
];
const prog = (...done: string[]) => done.map((s) => ({ unit_slug: s, step_index: 6, completed_at: "2026-12-01T00:00:00Z" }));
const base = { units, subjects, lessons, completedLessons: new Set<string>(), cefr: null as string | null, courseVisible: true, studyVisible: true };
const build = (over: Record<string, unknown> = {}) => lp.buildLearningPath({ ...base, unitProgress: [], ...over });
const all = (p: { levels: { items: unknown[] }[]; stages: { items: unknown[] }[] }) => [...p.levels, ...p.stages].flatMap((g) => g.items) as { code: string; state: string; slug: string; n: number }[];

test("U2a: 0 selesai → 'Sekarang' = modul pertama A0, 'Modul 1 dari M' (M dihitung dari data)", () => {
  const p = build();
  assert.equal(p.summary.current.slug, "huruf");
  assert.equal(p.summary.current.code, "A0.1");
  assert.deepEqual(p.summary.indexOf, { n: 1, m: 10 }); // 7 unit + 3 mata pelajaran
  assert.equal(p.summary.done, null);
  assert.equal(p.summary.next.slug, "salam");
  assert.equal(p.summary.percentToNext, 0);
  assert.equal(p.summary.groupLabel, "Level A0");
  assert.equal(p.summary.nextLabel, "A1");
  assert.equal(p.fallback, false);
});

test("U2b: sebagian selesai → status done/current/todo benar dan % menuju level = selesai ÷ total level", () => {
  const p = build({ unitProgress: prog("huruf", "salam", "angka") });
  const byCode = Object.fromEntries(all(p).map((i) => [i.code, i.state]));
  assert.equal(byCode["A0.1"], "done");
  assert.equal(byCode["A0.2"], "done");
  assert.equal(byCode["A1.1"], "done");
  assert.equal(byCode["A1.2"], "current");
  assert.equal(byCode["A1.3"], "todo");
  assert.equal(p.summary.current.slug, "rumah");
  assert.equal(p.summary.done.slug, "angka");
  assert.equal(p.summary.next.slug, "tempat");
  assert.equal(p.summary.groupLabel, "Level A1");
  assert.equal(p.summary.percentToNext, 33); // 1 dari 3 unit A1
  assert.equal(p.summary.nextLabel, "A2");
  assert.deepEqual(p.summary.indexOf, { n: 4, m: 10 });
  assert.equal(p.levels.find((l: { code: string }) => l.code === "A1").open, true);
  assert.equal(p.levels.find((l: { code: string }) => l.code === "A0").open, false);
});

test("unit yang sedang dikerjakan didahulukan atas unit pertama yang belum selesai", () => {
  const p = build({ unitProgress: [{ unit_slug: "tempat", step_index: 2, completed_at: null }] });
  assert.equal(p.summary.current.slug, "tempat");
  assert.equal(p.summary.current.started, true);
  assert.equal(p.summary.current.progress.done, 2);
});

test("U2c: semua A2 selesai + levelUpTarget → gerbang ready; tanpa levelUpTarget hanya informasi", () => {
  const allUnits = prog(...units.map((u) => u.slug));
  const notReady = build({ unitProgress: allUnits });
  assert.equal(notReady.gates.length, 1);
  assert.equal(notReady.gates[0].after, "A2");
  assert.equal(notReady.gates[0].ready, false);
  const ready = build({ unitProgress: allUnits, levelUpTarget: "B1" });
  assert.equal(ready.gates[0].ready, true);
  assert.equal(ready.gates[0].target, "B1");
  assert.equal(ready.gates[0].href, "/english-lab/level-test");
  // A2 belum selesai → tidak ready walau tes terbuka
  assert.equal(build({ unitProgress: prog("huruf"), levelUpTarget: "B1" }).gates[0].ready, false);
  // Setelah semua kursus selesai, 'Sekarang' pindah ke tahap Modul
  assert.equal(ready.summary.current.kind, "subject");
  assert.equal(ready.summary.current.code, "F.1");
  assert.equal(ready.summary.groupKind, "stage");
  assert.equal(ready.summary.groupLabel, "Tahap Fondasi");
  assert.ok(!/B1|B2|C1/.test(ready.summary.groupLabel), "tahap tidak diberi label CEFR (Q5)");
});

test("U2d: flag mati → fallback; hanya satu bagian yang tampil bila satu flag menyala", () => {
  const off = build({ courseVisible: false, studyVisible: false });
  assert.equal(off.fallback, true);
  assert.equal(off.levels.length, 0);
  assert.equal(off.stages.length, 0);
  assert.equal(off.summary.current, null);
  const onlyStudy = build({ courseVisible: false });
  assert.equal(onlyStudy.fallback, false);
  assert.equal(onlyStudy.levels.length, 0);
  assert.equal(onlyStudy.summary.current.code, "F.1");
  assert.equal(onlyStudy.gates.length, 0);
  const onlyCourse = build({ studyVisible: false });
  assert.equal(onlyCourse.stages.length, 0);
  assert.equal(onlyCourse.summary.indexOf.m, 7);
});

test("U2e: tidak ada status terkunci; hanya done/current/todo, dan satu 'current'", () => {
  for (const progress of [[], prog("huruf"), prog(...units.map((u) => u.slug))]) {
    const items = all(build({ unitProgress: progress }));
    assert.ok(items.every((i) => ["done", "current", "todo"].includes(i.state)));
    assert.ok(items.filter((i) => i.state === "current").length <= 1);
  }
  const src = fs.readFileSync(path.join(repo, "lib/learning-path.ts"), "utf8");
  assert.ok(!/locked|terkunci:\s*true/i.test(src.replace(/Tidak ada yang dikunci|tidak mengunci|terkunci\./g, "")), "tidak ada status kunci");
});

test("U2f: kode modul unik (A1.3, F.2, T.1); urutan di dalam level mengikuti sort_order", () => {
  const items = all(build());
  const codes = items.map((i) => i.code);
  assert.equal(new Set(codes).size, codes.length);
  assert.deepEqual(codes, ["A0.1", "A0.2", "A1.1", "A1.2", "A1.3", "A2.1", "A2.2", "F.1", "F.2", "T.1"]);
  assert.deepEqual(items.map((i) => i.n), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  const shuffled = build({ units: [...units].reverse() });
  assert.deepEqual(all(shuffled).map((i) => i.code), codes);
});

test("pengguna B1 ke atas melewati unit kursus yang belum selesai (tidak dikunci), kecuali yang sedang dikerjakan", () => {
  const b1 = build({ cefr: "B1" });
  assert.equal(b1.summary.current.code, "F.1");
  assert.equal(all(b1).find((i) => i.code === "A0.1")!.state, "todo"); // tetap terbuka
  const started = build({ cefr: "B2", unitProgress: [{ unit_slug: "rumah", step_index: 1, completed_at: null }] });
  assert.equal(started.summary.current.slug, "rumah");
  // A2 dan pemula tanpa level mulai dari A0
  assert.equal(build({ cefr: "A2" }).summary.current.code, "A0.1");
  assert.equal(build({ cefr: "A1" }).summary.current.code, "A0.1");
});

test("mata pelajaran: progres pelajaran, selesai bila semua pelajaran selesai, Lanjutkan ke pelajaran pertama yang belum selesai", () => {
  const p = build({ unitProgress: prog(...units.map((u) => u.slug)), completedLessons: new Set(["baca-1"]) });
  const baca = p.stages[0].items[0];
  assert.deepEqual(baca.progress, { done: 1, total: 2 });
  assert.equal(baca.state, "current");
  assert.equal(baca.continueHref, "/modul/baca/baca-2");
  assert.equal(baca.href, "/modul/baca");
  const done = build({ unitProgress: prog(...units.map((u) => u.slug)), completedLessons: new Set(["baca-1", "baca-2"]) });
  assert.equal(done.stages[0].items[0].state, "done");
  assert.equal(done.summary.current.slug, "tulis");
  assert.equal(done.summary.done.slug, "baca");
  assert.equal(done.stages[0].done, 1);
  assert.equal(done.stages[0].total, 2);
});

test("modul tanpa isi ditandai empty dan tidak dipilih sebagai 'Sekarang'", () => {
  const emptyFirst = build({ units: [{ ...units[0], ready_steps: 0 }, ...units.slice(1)] });
  assert.equal(emptyFirst.levels[0].items[0].empty, true);
  assert.equal(emptyFirst.summary.current.slug, "salam");
  const noLessons = build({ lessons: [] });
  assert.equal(noLessons.stages[0].items.every((i: { empty: boolean }) => i.empty), true);
});

test("semua selesai → allDone, tanpa 'Sekarang', 100%", () => {
  const p = build({
    unitProgress: prog(...units.map((u) => u.slug)),
    completedLessons: new Set(lessons.map((l) => l.slug)),
  });
  assert.equal(p.summary.allDone, true);
  assert.equal(p.summary.current, null);
  assert.equal(p.summary.percentToNext, 100);
  assert.equal(p.summary.done.slug, "esai");
});

test("U3: latihan pendukung per modul (grammar slug dari langkah unit, tool_paths pelajaran, pasangan bunyi)", () => {
  const p = build();
  const angka = all(p) && p.levels[1].items[0];
  assert.deepEqual(angka.support, [{ label: "To be", href: "/english-lab/grammar/to-be" }]); // slug yang sama tidak ganda
  const baca = p.stages[0].items[0];
  assert.deepEqual(baca.support.map((s: { href: string }) => s.href), ["/pasangan-bunyi", "/kesalahan-umum", "/tools/pronunciation-clinic"]);
  assert.equal(baca.support[0].label, "Pasangan Bunyi");
  assert.deepEqual(p.stages[0].items[1].support, []);
  // batas empat tautan
  const many = build({ lessons: [{ slug: "baca-1", subject_slug: "baca", sort_order: 1, tool_paths: ["/a", "/b", "/c", "/d", "/e", "/f"] }] });
  assert.equal(many.stages[0].items[0].support.length, 4);
  // labelOf bisa diganti
  const custom = build({ labelOf: (x: string) => `L:${x}` });
  assert.equal(custom.stages[0].items[0].support[0].label, "L:/pasangan-bunyi");
});

test("findPathItem menemukan kode modul untuk halaman pelajaran", () => {
  const p = build();
  assert.equal(lp.findPathItem(p, "subject", "tulis").code, "F.2");
  assert.equal(lp.findPathItem(p, "unit", "tempat").code, "A1.3");
  assert.equal(lp.findPathItem(p, "unit", "tidak-ada"), null);
  assert.equal(lp.stageCode("pendalaman"), "P");
});

test("T3 rentang CEFR: campuran level dan prasyarat, kosong sebelum migrasi", () => {
  assert.equal(lp.cefrRange(["A2", "B1–B2", null, "A0"]), "A2–B2");
  assert.equal(lp.cefrRange([null, undefined]), null);
  const p = build({ units: units.map((u) => ({ ...u, cefr_ref: "A1" })), lessons: lessons.map((l, i) => ({ ...l, cefr_level: i === 0 ? "A2" : "B2" })) });
  assert.equal(p.levels[0].range, "A1");
  assert.equal(p.stages[0].range, "A2–B2");
  assert.equal(build().stages[0].range, null);
});

test("T2 jendela jalur: awal, tengah, akhir level dan semua selesai", () => {
  const many = Array.from({ length: 6 }, (_, i) => ({ ...units[0], slug: `unit-${i}`, cefr_level: "A1", sort_order: i }));
  for (const [done, expected, current] of [[0, [1, 2, 3, 4], 0], [3, [2, 3, 4, 5], 2], [5, [3, 4, 5, 6], 3]] as const) {
    const p = build({ units: many, subjects: [], lessons: [], unitProgress: prog(...many.slice(0, done).map((u) => u.slug)) });
    const w = lp.pathWindow(p);
    assert.deepEqual(w.localNumbers, expected);
    assert.equal(w.currentIndex, current);
    assert.equal(w.points[current].state, "current");
    assert.ok(w.points.length <= 4);
  }
  assert.equal(lp.pathWindow(build({ units: [], subjects: [], lessons: [] })), null);
  assert.equal(lp.pathWindow(build({ units: many, subjects: [], lessons: [], unitProgress: prog(...many.map((u) => u.slug)) })), null);
});

console.log(`\n${passed} lulus, 0 gagal`);
