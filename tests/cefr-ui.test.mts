// Uji tampilan CEFR (C5a-C5c, C6-C8): teks tiga jenis, rincian deskriptor, jujur soal halaman, tahan tanpa kolom. Jalankan:
//   node --no-warnings tests/cefr-ui.test.mts <path-repo>
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repo = path.resolve(process.argv[2] ?? ".");
const c = await import(pathToFileURL(path.join(repo, "lib/cefr-data.ts")).href);
const read = (p: string) => fs.readFileSync(path.join(repo, p), "utf8");
const mapping = JSON.parse(read("content/cefr/mapping.json"));

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

const desc = { id: "overall-reading-comprehension-A1-p54-a609c06c9a", skala: "Overall reading comprehension", level: "A1", ringkasan: "Memahami teks sangat pendek.", halaman: 54, halaman_jenis: "cetak" };
const capaian = c.parseCefrInfo({ cefr_kind: "capaian", cefr_level: "B1", cefr_ui: "Berlatih menjelaskan makna kata.", cefr_descriptors: [desc], cefr_related: [] });
const prasyarat = c.parseCefrInfo({ cefr_kind: "prasyarat", cefr_level: "B2", cefr_ui: null, cefr_descriptors: [], cefr_related: [{ skala: "Processing text in writing", sumber: "CEFR CV 2020" }, { skala: "Reading for information and argument" }] });
const tidak = c.parseCefrInfo({ cefr_kind: "tidak_berlaku", cefr_level: null });

test("C5a capaian: 'Mengacu CEFR B1' + teks_ui + deskriptor", () => {
  assert.equal(c.cefrBadgeText(capaian), "Mengacu CEFR B1");
  assert.equal(capaian.ui, "Berlatih menjelaskan makna kata.");
  assert.equal(capaian.descriptors.length, 1);
  assert.equal(c.cefrRelatedText(capaian), null);
});

test("C5a prasyarat: 'Disarankan mulai dari level B2' + 'Terkait: <skala>'", () => {
  assert.equal(c.cefrBadgeText(prasyarat), "Disarankan mulai dari level B2");
  assert.equal(c.cefrRelatedText(prasyarat), "Terkait: Processing text in writing; Reading for information and argument");
});

test("C5a tidak_berlaku: pelajaran bahasa Indonesia tidak diukur dengan CEFR bahasa Inggris", () => {
  assert.equal(c.cefrBadgeText(tidak), "Pelajaran bahasa Indonesia, tidak diukur dengan CEFR bahasa Inggris");
  assert.equal(tidak.level, null);
  assert.equal(c.cefrRelatedText(tidak), null);
});

test("C5b unit: bunyi-huruf 'A1 · jalur mulai dari nol'; unit lain 'Mengacu CEFR A1'", () => {
  const bunyi = c.parseCefrInfo({ cefr_kind: "capaian", cefr_ref_level: "A1", cefr_label_path: "A0", cefr_ui: "Berlatih bunyi huruf." }, "cefr_ref_level");
  assert.equal(c.cefrBadgeText(bunyi, "unit"), "A1 · jalur mulai dari nol");
  const salam = c.parseCefrInfo({ cefr_kind: "capaian", cefr_ref_level: "A1", cefr_label_path: null }, "cefr_ref_level");
  assert.equal(c.cefrBadgeText(salam, "unit"), "Mengacu CEFR A1");
  assert.equal(bunyi.level, "A1");
});

test("jujur soal halaman: sumber memakai halaman cetak; #page hanya bila selisih PDF terverifikasi", () => {
  assert.equal(c.descriptorSourceText(c.parseCefrInfo({ cefr_kind: "capaian", cefr_level: "A1", cefr_descriptors: [desc] }).descriptors[0]), "CEFR Companion Volume 2020, hlm. 54");
  assert.equal(c.CEFR_PDF_PAGE_OFFSET, 0, "halaman cetak 54 dan 98 cocok dengan halaman PDF berbasis satu");
  assert.equal(c.descriptorPdfUrl(desc), `${c.CEFR_SOURCE_URL}#page=54`);
  assert.equal(c.descriptorPdfUrl(desc, 12), `${c.CEFR_SOURCE_URL}#page=66`);
  assert.match(c.CEFR_SOURCE_URL, /^https:\/\/rm\.coe\.int\//);
  assert.equal(c.CEFR_NOT_CERTIFICATION, "Mengacu CEFR, bukan sertifikasi.");
});

test("C6 'Terakhir diperiksa: <tanggal> · Tim LLL'; kosong atau rusak = tidak tampil", () => {
  assert.equal(c.reviewedAtText("2026-12-04T10:00:00Z"), "Terakhir diperiksa: 4 Desember 2026 · Tim LLL");
  assert.equal(c.reviewedAtText(null), null);
  assert.equal(c.reviewedAtText("bukan tanggal"), null);
  assert.equal(c.reviewedAtText(""), null);
});

test("tahan data kosong atau rusak: tanpa kolom (null), jenis tak dikenal, deskriptor rusak dibuang", () => {
  assert.equal(c.parseCefrInfo(null), null);
  assert.equal(c.parseCefrInfo({}), null);
  assert.equal(c.parseCefrInfo({ cefr_kind: "lain" }), null);
  const messy = c.parseCefrInfo({ cefr_kind: "capaian", cefr_level: "A2", cefr_descriptors: [null, 5, { id: "x" }, desc, { ...desc, halaman: 0 }], cefr_related: "bukan larik" });
  assert.equal(messy.descriptors.length, 1);
  assert.deepEqual(messy.related, []);
  for (const code of ["42703", "42P01", "PGRST204", "PGRST205"]) assert.equal(c.isMissingCefrSchema({ code }), true, code);
  assert.equal(c.isMissingCefrSchema({ code: "23505" }), false);
  assert.equal(c.isMissingCefrSchema(null), false);
});

test("C8 item perlu_tinjau tampil seperti biasa: tidak ada penanda ke pengguna (skrip dan komponen tidak membawa 'perlu_tinjau')", () => {
  assert.ok(!/perlu_tinjau|perlu tinjau/i.test(read("lib/cefr-data.ts")));
  assert.ok(!/perlu_tinjau|perlu tinjau/i.test(read("components/learn/CefrBlock.tsx")));
  assert.ok(Object.values(mapping.lessons).some((l) => (l as { perlu_tinjau: boolean }).perlu_tinjau), "data memang punya item perlu_tinjau");
  assert.ok(!/perlu_tinjau/.test(read("scripts/apply-cefr-mapping.mts").split("planCefrMapping")[1].split("export function readSlugDb")[0]), "rencana tulis tidak menyimpan penanda internal");
});

test("pemasangan: blok CEFR di bawah judul pelajaran dan unit, ReviewedAt di pelajaran; pemuat jatuh ke kueri lama tanpa kolom", () => {
  const lesson = read("app/(dashboard)/modul/[subject]/[lesson]/page.tsx");
  assert.match(lesson, /<CefrBlock info=\{lesson\.cefr\} \/>/);
  assert.match(lesson, /<ReviewedAt iso=\{lesson\.reviewed_at\} \/>/);
  assert.ok(lesson.indexOf("<CefrBlock") > lesson.indexOf("{lesson.title}") && lesson.indexOf("<CefrBlock") < lesson.indexOf("Tujuan pelajaran"));
  assert.match(read("app/(dashboard)/kursus/[slug]/page.tsx"), /<CefrBlock info=\{unit\.cefr\} scope="unit" \/>/);
  assert.match(read("lib/study-server.ts"), /isMissingCefrSchema\(res\.error\)/);
  assert.match(read("lib/study-server.ts"), /isMissingCefrSchema\(lessonsRes\.error\)/);
  assert.match(read("lib/course-server.ts"), /isMissingCefrSchema\(res\.error\)/);
  const block = read("components/learn/CefrBlock.tsx");
  assert.match(block, /<details/);
  assert.match(block, /Deskriptor CEFR/);
  assert.match(block, /if \(!info\) return null/);
});

test("C7 isi pelajaran tidak berubah: halaman tidak menulis ke study_lessons; mapping tidak memuat body_md", () => {
  assert.ok(!/body_md|summary_md/.test(JSON.stringify(mapping)));
  assert.ok(!/\.update\(|\.upsert\(|\.insert\(/.test(read("lib/study-server.ts").split("export async function loadLesson")[1].split("export async function loadTask")[0]));
});

console.log(`\n${passed} lulus, 0 gagal`);
