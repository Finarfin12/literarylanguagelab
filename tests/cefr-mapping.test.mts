// Uji skrip seed CEFR (T5): mapping.json lengkap, id bank utuh, kolom yang ditulis dibatasi, dry-run tanpa koneksi.
// Jalankan: node --no-warnings tests/cefr-mapping.test.mts <path-repo>
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repo = path.resolve(process.argv[2] ?? ".");
const mod = await import(pathToFileURL(path.join(repo, "scripts/apply-cefr-mapping.mts")).href);
const mapping = JSON.parse(fs.readFileSync(path.join(repo, "content/cefr/mapping.json"), "utf8"));
const lessonSlugs: string[] = mod.readSlugDb(path.join(repo, "content/cefr/slug-db.txt"));
const unitSlugs: string[] = mod.readUnitSlugs(repo);

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

test("mapping.json: 150 pelajaran, 12 unit, 30 mata pelajaran, 4 tahap, bank 94 deskriptor", () => {
  assert.equal(Object.keys(mapping.lessons).length, 150);
  assert.equal(Object.keys(mapping.units).length, 12);
  assert.equal(Object.keys(mapping.subjects).length, 30);
  assert.deepEqual(Object.keys(mapping.stages).sort(), ["fondasi", "lanjut", "pendalaman", "transisi"]);
  assert.equal(mapping.bank.length, 94);
});

test("150 slug pelajaran cocok persis dengan slug DB (konten/modul) dan 12 slug unit cocok dengan migrasi Kursus Dasar", () => {
  assert.equal(lessonSlugs.length, 150);
  assert.deepEqual(Object.keys(mapping.lessons).sort(), [...lessonSlugs].sort());
  assert.equal(unitSlugs.length, 12);
  assert.deepEqual(Object.keys(mapping.units).sort(), [...unitSlugs].sort());
});

test("rencana: tanpa masalah; semua id deskriptor ada di bank; 150 + 12 + 94 baris", () => {
  const plan = mod.planCefrMapping(mapping, lessonSlugs, unitSlugs);
  assert.deepEqual(plan.problems, []);
  assert.equal(plan.lessons.length, 150);
  assert.equal(plan.units.length, 12);
  assert.equal(plan.bank.length, 94);
  const ids = new Set(plan.bank.map((b: { id: string }) => b.id));
  assert.equal(ids.size, 94);
  for (const l of plan.lessons) for (const d of l.patch.cefr_descriptors as { id: string }[]) assert.ok(ids.has(d.id), `${l.slug}: ${d.id}`);
  for (const u of plan.units) for (const d of u.patch.cefr_descriptors as { id: string }[]) assert.ok(ids.has(d.id), `${u.slug}: ${d.id}`);
});

test("C1/C7: tiga jenis terisi benar dan HANYA kolom CEFR yang ditulis (body, objectives, summary, task, sources tidak disentuh)", () => {
  const plan = mod.planCefrMapping(mapping, lessonSlugs, unitSlugs);
  const kinds = plan.lessons.reduce((m: Record<string, number>, l: { patch: { cefr_kind: string } }) => ((m[l.patch.cefr_kind] = (m[l.patch.cefr_kind] ?? 0) + 1), m), {});
  assert.deepEqual(kinds, { capaian: 60, prasyarat: 80, tidak_berlaku: 10 });
  for (const l of plan.lessons) assert.deepEqual(Object.keys(l.patch).sort(), [...mod.LESSON_COLUMNS].sort());
  for (const u of plan.units) assert.deepEqual(Object.keys(u.patch).sort(), [...mod.UNIT_COLUMNS].sort());
  const forbidden = ["body_md", "objectives", "summary_md", "task", "sources", "slug", "title", "status", "cefr_level_course"];
  for (const col of [...mod.LESSON_COLUMNS, ...mod.UNIT_COLUMNS]) assert.ok(!forbidden.includes(col), col);
  // unit: cefr_level (level kursus A0-A2) tidak ditulis; rujukan CEFR memakai kolom terpisah
  assert.ok(!(mod.UNIT_COLUMNS as readonly string[]).includes("cefr_level"));
  assert.ok((mod.UNIT_COLUMNS as readonly string[]).includes("cefr_ref_level"));
  // pelajaran lama (reviewed_at) tidak ditimpa
  assert.ok(!(mod.LESSON_COLUMNS as readonly string[]).includes("reviewed_at"));
});

test("aturan jenis: capaian punya level + deskriptor, prasyarat punya level, tidak_berlaku tanpa level; bunyi-huruf = A1 jalur A0", () => {
  const plan = mod.planCefrMapping(mapping, lessonSlugs, unitSlugs);
  for (const l of plan.lessons) {
    const p = l.patch;
    if (p.cefr_kind === "capaian") assert.ok(p.cefr_level && (p.cefr_descriptors as unknown[]).length >= 1, l.slug);
    if (p.cefr_kind === "prasyarat") assert.ok(p.cefr_level, l.slug);
    if (p.cefr_kind === "tidak_berlaku") assert.equal(p.cefr_level, null, l.slug);
  }
  const bunyi = plan.units.find((u: { slug: string }) => u.slug === "bunyi-huruf").patch;
  assert.equal(bunyi.cefr_ref_level, "A1");
  assert.equal(bunyi.cefr_label_path, "A0");
  assert.match(String(bunyi.cefr_ui), /Berlatih bunyi huruf/);
});

test("deskriptor di rencana memakai halaman cetak dan sumber CV 2020", () => {
  const plan = mod.planCefrMapping(mapping, lessonSlugs, unitSlugs);
  for (const b of plan.bank) {
    assert.ok(Number.isInteger(b.page) && b.page >= 1);
    assert.equal(b.page_kind, "cetak");
    assert.match(b.source_url, /rm\.coe\.int\/cefr-companion-volume/);
    assert.ok(b.summary_id.length > 10);
  }
});

test("masalah terdeteksi: slug asing, deskriptor tak dikenal, jenis salah, capaian tanpa deskriptor, slug DB yang belum dipetakan", () => {
  const bad = JSON.parse(JSON.stringify(mapping));
  bad.lessons["slug-asing"] = { jenis: "capaian", level: "B1", descriptors: [{ id: "tidak-ada" }] };
  bad.lessons[lessonSlugs[0]].jenis = "lain";
  bad.lessons[lessonSlugs[1]] = { jenis: "capaian", level: "A2", descriptors: [] };
  delete bad.lessons[lessonSlugs[2]];
  const problems: string[] = mod.planCefrMapping(bad, lessonSlugs, unitSlugs).problems;
  assert.ok(problems.some((p) => p.includes("slug-asing: slug tidak ada di DB")));
  assert.ok(problems.some((p) => p.includes("tidak-ada tidak ada di bank")));
  assert.ok(problems.some((p) => p.includes("jenis 'lain'")));
  assert.ok(problems.some((p) => p.includes("capaian wajib punya level dan deskriptor")));
  assert.ok(problems.some((p) => p.includes(`${lessonSlugs[2]}: ada di DB tetapi belum dipetakan`)));
});

test("dry-run (bawaan): exit 0, melaporkan jumlah baris, tidak butuh koneksi atau kunci", () => {
  const env = { ...process.env };
  delete env.SUPABASE_SERVICE_ROLE_KEY;
  delete env.NEXT_PUBLIC_SUPABASE_URL;
  const res = spawnSync(process.execPath, ["--no-warnings", path.join(repo, "scripts/apply-cefr-mapping.mts")], { cwd: repo, encoding: "utf8", env });
  assert.equal(res.status, 0, res.stderr);
  assert.match(res.stdout, /Pelajaran yang akan diubah\s*: 150/);
  assert.match(res.stdout, /Unit yang akan diubah\s*: 12/);
  assert.match(res.stdout, /Bank deskriptor yang di-upsert : 94/);
  assert.match(res.stdout, /DRY-RUN: tidak ada yang ditulis/);
});

test("--apply tanpa kunci, atau tanpa --confirm-host yang cocok, gagal dan tidak menulis apa pun", () => {
  const noKey = spawnSync(process.execPath, ["--no-warnings", path.join(repo, "scripts/apply-cefr-mapping.mts"), "--apply"], { cwd: repo, encoding: "utf8", env: { ...process.env, SUPABASE_SERVICE_ROLE_KEY: "", NEXT_PUBLIC_SUPABASE_URL: "", SUPABASE_URL: "" } });
  assert.notEqual(noKey.status, 0);
  assert.match(noKey.stderr, /butuh NEXT_PUBLIC_SUPABASE_URL/);
  const wrongHost = spawnSync(process.execPath, ["--no-warnings", path.join(repo, "scripts/apply-cefr-mapping.mts"), "--apply", "--confirm-host", "lain.example"], {
    cwd: repo,
    encoding: "utf8",
    env: { ...process.env, SUPABASE_SERVICE_ROLE_KEY: "kunci-palsu", NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:9", SUPABASE_URL: "" },
  });
  assert.notEqual(wrongHost.status, 0);
  assert.match(wrongHost.stderr, /--confirm-host harus sama dengan host tujuan/);
});

test("migrasi 0029: idempoten, tidak menyentuh isi pelajaran, bank baca-saja (RLS select saja), course_units.cefr_level tidak ditambah ulang", () => {
  const sql = fs.readFileSync(path.join(repo, "supabase/migrations/0029_cefr_mapping.sql"), "utf8");
  const code = sql.split("\n").filter((l) => !l.trim().startsWith("--")).join("\n");
  assert.ok(!/\bDROP\s+TABLE\b|\bDELETE\b|\bTRUNCATE\b/i.test(code), "tidak ada perintah destruktif di luar komentar rollback");
  assert.ok(!/ALTER TABLE \w+ DROP/i.test(code));
  assert.ok(!/body_md|objectives|summary_md/.test(code));
  assert.ok((code.match(/ADD COLUMN IF NOT EXISTS/g) ?? []).length >= 12);
  assert.match(code, /CREATE TABLE IF NOT EXISTS cefr_descriptors/);
  assert.match(code, /ENABLE ROW LEVEL SECURITY/);
  assert.match(code, /DROP POLICY IF EXISTS cefr_descriptors_select/);
  assert.match(code, /FOR SELECT USING \(true\)/);
  assert.ok(!/FOR (INSERT|UPDATE|DELETE|ALL)/.test(code), "tidak ada policy tulis");
  assert.ok(!/course_units ADD COLUMN IF NOT EXISTS cefr_level\b/.test(code));
  assert.match(code, /cefr_ref_level/);
  assert.match(code, /cefr_kind TEXT CHECK \(cefr_kind IN \('capaian', 'prasyarat', 'tidak_berlaku'\)\)/);
});

console.log(`\n${passed} lulus, 0 gagal`);
