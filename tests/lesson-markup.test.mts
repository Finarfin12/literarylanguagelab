// Uji lib/lesson-markup.ts (U5; K19-K22) dan pemasangannya di halaman pelajaran. Jalankan:
//   node --no-warnings tests/lesson-markup.test.mts <path-repo>
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repo = path.resolve(process.argv[2] ?? ".");
const lm = await import(pathToFileURL(path.join(repo, "lib/lesson-markup.ts")).href);
const lp = await import(pathToFileURL(path.join(repo, "lib/learning-path.ts")).href);
const read = (p: string) => fs.readFileSync(path.join(repo, p), "utf8");

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

const words = (n: number) => Array.from({ length: n }, (_, i) => `kata${i}`).join(" ");

test("U5 waktu baca: 400 kata → 2 menit, 10 kata → 1 menit, kosong → 1, 200 kata per menit", () => {
  assert.equal(lm.parseLessonMarkup(words(400)).minutes, 2);
  assert.equal(lm.parseLessonMarkup(words(10)).minutes, 1);
  assert.equal(lm.parseLessonMarkup("").minutes, 1);
  assert.equal(lm.parseLessonMarkup(null).minutes, 1);
  assert.equal(lm.parseLessonMarkup(words(1000)).minutes, 5);
  assert.equal(lm.WORDS_PER_MINUTE, 200);
  assert.equal(lm.readingMinutes(Number.NaN), 1);
});

test("U5 hitung kata: istilah dihitung katanya saja, penanda Markdown dan pemisah langkah tidak dihitung", () => {
  assert.equal(lm.countWords("Satu {{dua|Penjelasan panjang sekali yang tidak ikut dihitung}} tiga"), 3);
  assert.equal(lm.countWords("## Judul\n\n**tebal** dan *miring*\n\n---\n\n> kutipan"), 5);
  assert.equal(lm.countWords("```langkah\nA b\n---\nC d\n```"), 4);
});

test("U5 {{istilah|penjelasan}} → tautan khusus term:, penjelasan bisa dibaca kembali", () => {
  const out = lm.termMarkdown("Kata {{preposition|Kata depan (in, on, at).}} penting.");
  assert.match(out, /\[preposition\]\(<term:/);
  const href = out.match(/<(term:[^>]+)>/)![1];
  assert.equal(lm.termFromHref(href), "Kata depan (in, on, at).");
  assert.equal(lm.termFromHref("https://contoh.id"), null);
  assert.equal(lm.termFromHref(undefined), null);
  assert.equal(lm.termFromHref("term:%E0%A4%A"), null); // penyandian rusak tidak melempar galat
  assert.equal(lm.termFromHref("term:"), null);
});

test("U5 markup rusak dibiarkan sebagai teks biasa", () => {
  for (const broken of ["{{tanpa penutup", "{{tanpa pemisah}}", "{{kosong|}}", "{{|tanpa istilah}}", "{ {a|b} }", "{{a|b"]) {
    assert.equal(lm.termMarkdown(broken), broken, broken);
  }
  // istilah dengan kurung siku tidak diubah (agar tidak merusak tautan Markdown)
  assert.equal(lm.termMarkdown("{{[x]|y}}"), "{{[x]|y}}");
  // dua istilah dalam satu baris
  const two = lm.termMarkdown("{{a|satu}} dan {{b|dua}}");
  assert.equal((two.match(/<term:/g) ?? []).length, 2);
});

const rich = [
  "Pembuka pelajaran.",
  "",
  "## Kenapa ini penting",
  "Alasan satu.",
  "",
  "Alasan dua.",
  "",
  "## Isi",
  "Teks isi dengan {{istilah|penjelasan}}.",
  "",
  "```langkah",
  "Langkah **satu**",
  "---",
  "Langkah dua",
  "---",
  "Langkah tiga",
  "```",
  "",
  "Penutup.",
].join("\n");

test("U5 bagian 'Kenapa ini penting' diambil sampai judul ## berikutnya dan dikeluarkan dari isi", () => {
  const p = lm.parseLessonMarkup(rich);
  assert.equal(p.why, "Alasan satu.\n\nAlasan dua.");
  const body = p.blocks.filter((b: { type: string }) => b.type === "md").map((b: { text: string }) => b.text).join("\n");
  assert.ok(!body.includes("Alasan"));
  assert.ok(body.includes("## Isi"));
  assert.ok(body.includes("Pembuka pelajaran."));
});

test("U5 blok langkah → diagram bertahap 3 langkah; teks di antaranya tetap", () => {
  const p = lm.parseLessonMarkup(rich);
  const steps = p.blocks.find((b: { type: string }) => b.type === "steps");
  assert.deepEqual(steps.steps, ["Langkah **satu**", "Langkah dua", "Langkah tiga"]);
  assert.deepEqual(p.blocks.map((b: { type: string }) => b.type), ["md", "steps", "md"]);
  assert.equal(p.blocks[2].text, "Penutup.");
});

test("U5 judul variasi ('Kenapa ini penting?', huruf besar) dikenali; tanpa bagian itu why = null (tidak dikarang)", () => {
  assert.equal(lm.parseLessonMarkup("## KENAPA INI PENTING?\nIsi.").why, "Isi.");
  assert.equal(lm.parseLessonMarkup("## Kenapa ini penting\n\nIsi.\n\n# Judul besar\nLain.").why, "Isi.");
  assert.equal(lm.parseLessonMarkup("Hanya isi biasa.").why, null);
  assert.equal(lm.parseLessonMarkup("## Kenapa ini penting\n").why, null); // bagian kosong disembunyikan
  assert.equal(lm.parseLessonMarkup("## Kenapa kamu perlu\nX").why, null);
});

test("U5 blok kode lain tidak ditafsirkan: judul 'Kenapa ini penting' dan ```langkah di dalam blok kode tetap teks", () => {
  const md = "```text\n## Kenapa ini penting\nbukan bagian\n```\n\nSesudah.";
  const p = lm.parseLessonMarkup(md);
  assert.equal(p.why, null);
  assert.equal(p.blocks.length, 1);
  assert.ok(p.blocks[0].text.includes("bukan bagian"));
});

test("U5 ```langkah tanpa penutup atau kosong dibiarkan sebagai teks", () => {
  const open = lm.parseLessonMarkup("Awal\n```langkah\nSatu\n---\nDua");
  assert.deepEqual(open.blocks.map((b: { type: string }) => b.type), ["md"]);
  assert.ok(open.blocks[0].text.includes("```langkah"));
  const empty = lm.parseLessonMarkup("A\n```langkah\n```\nB");
  assert.deepEqual(empty.blocks.map((b: { type: string }) => b.type), ["md"]);
  const single = lm.parseLessonMarkup("```langkah\nHanya satu\n```");
  assert.deepEqual(single.blocks, [{ type: "steps", steps: ["Hanya satu"] }]);
});

test("U5 konten tanpa markup baru tampil sama: satu blok teks, tanpa kotak dan diagram", () => {
  const md = "## Judul\n\nParagraf biasa dengan **tebal**.\n\n- butir";
  const p = lm.parseLessonMarkup(md);
  assert.equal(p.why, null);
  assert.deepEqual(p.blocks, [{ type: "md", text: md }]);
  assert.equal(lm.termMarkdown(md), md);
});

test("teks Salin: judul, kotak Kenapa, istilah dengan penjelasan dalam kurung, langkah bernomor", () => {
  const text = lm.lessonPlainText("Judul Pelajaran", rich);
  assert.ok(text.startsWith("Judul Pelajaran"));
  assert.match(text, /Kenapa ini penting\?\nAlasan satu\./);
  assert.match(text, /istilah \(penjelasan\)/);
  assert.match(text, /Langkah 2: Langkah dua/);
  assert.ok(!text.includes("{{") && !text.includes("```"));
});

test("kode modul tanpa membangun peta: subjectCode (F.2) dan unitCode (A1.3) selaras dengan peta", () => {
  const subjects = [
    { slug: "b", stage: "transisi", title: "B", sort_order: 3 },
    { slug: "a1", stage: "fondasi", title: "A1", sort_order: 1 },
    { slug: "a2", stage: "fondasi", title: "A2", sort_order: 2 },
  ];
  assert.equal(lp.subjectCode(subjects, "a2"), "F.2");
  assert.equal(lp.subjectCode(subjects, "b"), "T.1");
  assert.equal(lp.subjectCode(subjects, "x"), null);
  const units = [
    { slug: "u3", title: "U3", cefr_level: "A1", sort_order: 3 },
    { slug: "u1", title: "U1", cefr_level: "A0", sort_order: 1 },
    { slug: "u2", title: "U2", cefr_level: "A1", sort_order: 2 },
  ];
  assert.equal(lp.unitCode(units, "u3"), "A1.2");
  assert.equal(lp.unitCode(units, "u1"), "A0.1");
  assert.equal(lp.unitCode(units, "nada"), null);
  const path = lp.buildLearningPath({ units, unitProgress: [], subjects, lessons: [], completedLessons: new Set(), cefr: null, courseVisible: true, studyVisible: true });
  for (const u of units) assert.equal(lp.findPathItem(path, "unit", u.slug).code, lp.unitCode(units, u.slug));
  for (const s of subjects) assert.equal(lp.findPathItem(path, "subject", s.slug).code, lp.subjectCode(subjects, s.slug));
});

test("pemasangan komponen: Istilah aksesibel, diagram bertahap, audio normal/lambat, kotak, Salin, Berikutnya", () => {
  const term = read("components/learn/Term.tsx");
  assert.match(term, /role="tooltip"/);
  assert.match(term, /aria-expanded/);
  assert.match(term, /aria-describedby/);
  assert.match(term, /Escape/);
  assert.match(term, /onFocus/);
  const diagram = read("components/learn/StepDiagram.tsx");
  assert.match(diagram, /Langkah sebelumnya/);
  assert.match(diagram, /Langkah berikutnya/);
  assert.match(diagram, /lll-step-in/);
  assert.match(read("app/globals.css"), /prefers-reduced-motion: reduce\) \{\s*\.lll-step-in \{ animation: none; \}/);
  const md = read("components/study/LessonMarkdown.tsx");
  assert.match(md, /ListenButtons/);
  assert.match(md, /urlTransform/);
  const listen = read("components/learn/ListenButtons.tsx");
  assert.match(listen, /speakText\(/);
  assert.match(listen, /slow/);
  const page = read("app/(dashboard)/modul/[subject]/[lesson]/page.tsx");
  for (const s of ["parseLessonMarkup", "WhyBox", "StepDiagram", "NextLesson", "CopyLessonButton", "menit baca"]) assert.ok(page.includes(s), s);
  assert.match(page, /parsed\.why &&/);
  // tidak ada HTML mentah: react-markdown dipakai tanpa rehype-raw
  assert.ok(!/rehype-raw|dangerouslySetInnerHTML/.test(md));
});

console.log(`\n${passed} lulus, 0 gagal`);
