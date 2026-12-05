
// Uji profil A3 (spek 15, R1-R9): label bukti, akses Tes Naik Level, kode halaman profil. Jalankan:
//   node --no-warnings tests/profile-a3.test.mts <path-repo>
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repo = path.resolve(process.argv[2] ?? ".");
const ev = await import(pathToFileURL(path.join(repo, "lib/evidence-labels.ts")).href);
const L = await import(pathToFileURL(path.join(repo, "lib/levels.ts")).href);
const read = (p: string) => fs.readFileSync(path.join(repo, p), "utf8");

const codeOnly = (t: string) => t.split(String.fromCharCode(10)).filter((l) => !l.trim().startsWith("//") && !l.trim().startsWith("*") && !l.trim().startsWith("/*")).join(String.fromCharCode(10));
let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

test("R3 semua sumber bukti yang dicatat kode punya label Indonesia (tanpa slug mentah)", () => {
  // Kumpulkan source: "..." dari semua pemanggil recordEvidence dan tabel ALLOWED di /api/skill-evidence
  const files = [
    "app/api/dialogue-simulator/feedback/route.ts",
    "app/api/evaluate-listening/route.ts",
    "app/api/grammar-clinic/route.ts",
    "app/api/skill-evidence/route.ts",
    "app/api/writing-challenge/evaluate/route.ts",
    "app/api/reading/quiz-result/route.ts",
    "lib/exercises/server.ts",
  ];
  const sources = new Set<string>(["level_test"]);
  for (const f of files) for (const m of read(f).matchAll(/source:\s*"([^"]+)"/g)) sources.add(m[1]);
  assert.ok(sources.has("exercise-session") && sources.has("grammar_clinic"));
  for (const s of sources) {
    const label = ev.evidenceLabel(s, "grammar");
    assert.ok(label && !/[_-]/.test(label), `${s} -> ${label}`);
    assert.notEqual(label, s);
  }
  assert.ok(!/[_-]/.test(ev.evidenceLabel("sumber_baru_tak_dikenal", "grammar")), "sumber asing tidak membocorkan slug");
  assert.equal(ev.evidenceLabel("sumber_baru_tak_dikenal"), "Aktivitas belajar");
  assert.equal(ev.evidenceLabel(null), null);
});

test("R3 exercise-session dilabeli menurut keterampilan: 'Latihan grammar', 'Latihan kosakata', ...", () => {
  assert.equal(ev.evidenceLabel("exercise-session", "grammar"), "Latihan grammar");
  assert.equal(ev.evidenceLabel("exercise-session", "vocabulary"), "Latihan kosakata");
  assert.equal(ev.evidenceLabel("exercise-session", "reading"), "Latihan membaca");
  assert.equal(ev.evidenceLabel("exercise-session", "listening"), "Latihan menyimak");
});

test("R2 satu langkah berikutnya per keterampilan, dengan tautan yang ada di aplikasi", () => {
  const skills = ["reading", "vocabulary", "grammar", "listening", "production"];
  assert.equal(new Set(skills.map((s) => ev.skillNextStep(s, "B1").href)).size, 5);
  assert.deepEqual(ev.skillNextStep("listening", "B1"), { label: "Coba Listening Test", href: "/english-lab/listening-test" });
  assert.equal(ev.skillNextStep("reading", "B1").label, "Baca teks B1 di Kata › Teks");
  assert.equal(ev.skillNextStep("reading", "B1").href, "/kata/teks?level=B1");
  assert.equal(ev.skillNextStep("reading", null).href, "/kata/teks");
  for (const s of skills) {
    const href = ev.skillNextStep(s, "B1").href.split("?")[0];
    assert.ok(fs.existsSync(path.join(repo, `app/(dashboard)${href}/page.tsx`)), `${href} tidak ada`);
  }
});

test("R7 aktivitas berbahasa Indonesia dari teks bebas activity_logs; yang asing tidak tampil mentah", () => {
  assert.equal(ev.activityText("Saved word: hesitation"), "Menyimpan kata hesitation");
  assert.equal(ev.activityText("reviewed_vocab"), "Mengulang kata");
  assert.equal(ev.activityText("Saved collocations for: run"), "Menyimpan kolokasi kata run");
  assert.equal(ev.activityText("Tool Used: Sentence Architect"), "Memakai alat Sentence Architect");
  assert.equal(ev.activityText("Tool Used: Paraphrase (formal)"), "Memakai alat Paraphrase");
  assert.equal(ev.activityText("Word Lookup: define"), "Mencari arti kata");
  assert.equal(ev.activityText("Completed Writing Challenge for Hamlet"), "Menyelesaikan Writing Challenge: Hamlet");
  assert.equal(ev.activityText("sesuatu_yang_baru"), "Aktivitas belajar");
  assert.equal(ev.activityText(null), "Aktivitas belajar");
});

test("R7 waktu relatif Indonesia", () => {
  const now = Date.parse("2026-12-05T12:00:00Z");
  assert.equal(ev.agoId("2026-12-05T11:59:40Z", now), "baru saja");
  assert.equal(ev.agoId("2026-12-05T11:30:00Z", now), "30 menit lalu");
  assert.equal(ev.agoId("2026-12-05T09:00:00Z", now), "3 jam lalu");
  assert.equal(ev.agoId("2026-12-03T12:00:00Z", now), "2 hari lalu");
  assert.equal(ev.agoId(null, now), "");
});

const ready = { target: "B1", ready: true };
const notReady = { target: "B1", ready: false };
const free = { allowed: true, nextAt: null, daysLeft: 0 };

test("R4 belum siap tetapi masa jeda lewat: tes BOLEH diambil", () => {
  const a = L.levelTestAccess(notReady, free);
  assert.equal(a.canStart, true);
  assert.equal(a.ready, false);
  assert.equal(a.reason, "ok");
  assert.equal(a.nextText, null);
  assert.equal(L.levelTestAccess(ready, free).canStart, true);
});

test("R4 masa jeda aktif: tidak boleh, dengan tanggal jujur (baik siap maupun belum siap)", () => {
  const last = "2026-12-01T10:00:00Z";
  const cd = L.canTakeLevelTest(last, new Date("2026-12-05T10:00:00Z"), 7);
  assert.equal(cd.allowed, false);
  for (const r of [ready, notReady]) {
    const a = L.levelTestAccess(r, cd);
    assert.equal(a.canStart, false);
    assert.equal(a.reason, "cooldown");
    assert.equal(a.nextText, "Tes berikutnya bisa diambil mulai 8 Desember 2026");
    assert.equal(a.daysLeft, 3);
  }
});

test("R4 level tertinggi: tidak ada target dan tidak bisa mulai; formatDateId", () => {
  const a = L.levelTestAccess({ target: null, ready: false }, free);
  assert.equal(a.canStart, false);
  assert.equal(a.reason, "top");
  assert.equal(L.formatDateId(new Date("2026-01-09T00:00:00Z")), "9 Januari 2026");
});

test("R2 kriteria memuat percent 0-100 untuk bilah", () => {
  const r = L.levelUpReadiness([], "A2", {}, L.DEFAULT_LEVEL_RULES);
  assert.equal(r.criteria.length, 5);
  for (const c of r.criteria) assert.ok(Number.isFinite(c.percent) && c.percent >= 0 && c.percent <= 100, c.key);
});

test("R4 API dan halaman tes tidak memblokir karena kesiapan; hanya masa jeda dan level tertinggi", () => {
  const route = read("app/api/level-test/route.ts");
  assert.ok(!/readiness\.ready/.test(route), "route level-test tidak boleh menolak karena kesiapan");
  assert.match(route, /formatDateId/);
  const summary = read("app/api/levels/summary/route.ts");
  assert.match(summary, /levelTestAccess/);
  assert.ok(!/readiness\.ready && cooldown\.allowed/.test(summary));
  const page = read("app/(dashboard)/english-lab/level-test/page.tsx");
  assert.ok(!/Syarat belum terpenuhi/.test(page));
  assert.match(page, /Tanda kesiapan/);
  assert.match(page, /Kamu bisa ikut tes kapan saja/);
  const target = read("lib/level-up-target.ts");
  assert.match(target, /loadLevelTestAccess/);
});

test("R2/R4 kartu Rapor level: teks resmi, tidak ada 'Penuhi semua syarat', tidak ada slug", () => {
  const ui = read("components/profile/LevelReport.tsx");
  assert.match(ui, /Kamu bisa ikut tes kapan saja\. Tanda di atas membantu memperkirakan kesiapanmu\./);
  assert.ok(!/Penuhi semua syarat/.test(ui));
  assert.match(ui, /CEFR_NOTE/);
  assert.match(ui, /FocusCard/);
  assert.match(read("lib/evidence-labels.ts"), /Mengacu CEFR, bukan sertifikasi\./);
});

test("R1/R5/R6/R8 halaman profil: kepala bergelombang, tanpa lencana/Idiom/Statistik, bio dan komunitas bersyarat", () => {
  const page = read("app/(dashboard)/profile/page.tsx");
  const header = read("components/profile/ProfileHeader.tsx");
  assert.match(header, /WavyBand/);
  assert.match(header, /bg-brand-tint text-brand-ink/);
  assert.match(header, /pose="membaca"/);
  assert.match(header, /Edit profil/);
  assert.ok(!/Pengikut|Mengikuti/.test(header), "pengikut tidak di kepala");
  assert.ok(!/user_badges|Pencapaian|Early Adopter|Vocab Explorer|Kutu Buku|Kolektor Kata/.test(page), "lencana tidak dirender");
  assert.ok(!/idioms/.test(page), "tanpa hitungan Idiom");
  assert.ok(!/Statistik Pembelajaran/.test(page));
  assert.match(page, /bio &&/);
  assert.match(page, /followers > 0 \|\| following > 0/);
  assert.match(page, /Komunitas:/);
  const sum = read("components/profile/LearningSummary.tsx");
  for (const k of ["Kata tersimpan", "Perlu diulang sekarang", "Teks dibaca", "Modul selesai", "Review 7 hari terakhir"]) assert.ok(sum.includes(k), k);
  assert.ok(!/Idiom/.test(codeOnly(sum)));
  assert.match(sum, /c\.hot/);
  assert.match(sum, /hot: s\.due > 0/);
  assert.match(read("components/profile/RecentActivity.tsx"), /slice\(0, 5\)/);
  assert.match(read("components/profile/RecentActivity.tsx"), /Lihat semua/);
  assert.ok(!fs.existsSync(path.join(repo, "components/profile/LevelProgressCard.tsx")), "kartu lama digantikan");
});

test("R9 antislop di layar profil: tanpa Sparkles/ArrowRight, kapital renggang, em dash, 'opsional'/'default'", () => {
  const code = (t: string) => t.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
  for (const f of ["app/(dashboard)/profile/page.tsx", "components/profile/ProfileHeader.tsx", "components/profile/LevelReport.tsx", "components/profile/LearningSummary.tsx", "components/profile/RecentActivity.tsx"]) {
    const src = code(read(f));
    assert.ok(!/\bSparkles\b|\bArrowRight\b/.test(src), f);
    assert.ok(!/uppercase[^"`]*tracking|tracking[^"`]*uppercase/.test(src), f);
    assert.ok(!/—/.test(src), f);
    assert.ok(!/\b(opsional|default)\b/i.test(src.replace(/export default/g, "")), f);
    assert.ok(!/\bAnda\b/.test(src), f);
  }
  assert.match(read("components/profile/ProfileHeader.tsx"), /min-h-\[44px\]/);
});

console.log(`\n${passed} lulus, 0 gagal`);
