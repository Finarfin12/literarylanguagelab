// Uji A8: teks pindaian jadi prosa (O1), tanda baca dirapikan (O2), puisi di teks bersih tetap verse (O3), header pembaca (O4).
// Jalankan: node --no-warnings tests/book-blocks.test.mts <path-repo>
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repo = path.resolve(process.argv[2] ?? ".");
const ia = await import(pathToFileURL(path.join(repo, "lib/internet-archive.ts")).href);
const bb = await import(pathToFileURL(path.join(repo, "lib/book-blocks.ts")).href);
const rt = await import(pathToFileURL(path.join(repo, "lib/reading-time.ts")).href);
const read = (p: string) => fs.readFileSync(path.join(repo, p), "utf8");

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}
type Block = { type: string; text: string };

// Cuplikan bentuk pindaian nyata (disederhanakan): baris pendek ~40 karakter yang dulu terbaca sebagai puisi
const SCAN = [
  "CHAPTER    II. ",
  "",
  "MR.   BENNET   was   among   the   ear- ",
  "liest  of  those  who  waited   on   Mr. ",
  "Bingley.     He  had  always  intended ",
  "to  visit  him,  though  to  the  last  always ",
  "assuring  his  wife  that  he  should  not ",
  "go  ;  and  till  the  evening  after  the ",
  "visit  was  paid   she  had  no  know- ",
  "ledge of  it. ",
  "",
  '"  I  hope  Mr.  Bingley  will  like  it,  Lizzy ." ',
  "said her mother. ",
].join("\n");

test("O1 baris pindaian dalam satu paragraf digabung jadi prosa; baris kosong = paragraf baru; judul bab sendiri", () => {
  const out = ia.cleanOcrText(SCAN);
  const paras = out.split("\n\n");
  assert.equal(paras.length, 3);
  assert.equal(paras[0], "CHAPTER II.");
  assert.ok(!paras[1].includes("\n"), "satu paragraf = satu baris");
  assert.ok(paras[1].startsWith("MR. BENNET was among the earliest of those who waited on Mr. Bingley. He had always intended to visit him"));
  assert.ok(paras[1].endsWith("knowledge of it."), "kata terpotong tanda hubung tetap digabung");
});

test("O1 hasilnya dibaca sebagai paragraf (bukan verse) oleh pemecah blok", () => {
  const blocks: Block[] = bb.buildReadableBlocks(ia.cleanOcrText(SCAN));
  assert.ok(blocks.length >= 2);
  assert.ok(blocks.every((b) => b.type !== "verse"), JSON.stringify(blocks.map((b) => b.type)));
  assert.equal(blocks[0].type, "heading");
  assert.equal(blocks[1].type, "paragraph");
  // tanpa penggabungan, teks yang sama memang terbaca sebagai puisi (penyebab bug)
  const raw = SCAN.split("\n\n")[1];
  assert.equal(bb.buildReadableBlocks(raw)[0].type, "verse");
});

test("O2 spasi sebelum tanda baca dan di dalam tanda kutip dirapikan", () => {
  assert.equal(ia.tidyOcrPunctuation("go ; and then , nothing ."), "go; and then, nothing.");
  assert.equal(ia.tidyOcrPunctuation('" I hope so ," she said.'), '"I hope so," she said.');
  assert.equal(ia.tidyOcrPunctuation('He said " I hope " .'), 'He said "I hope".');
  const out = ia.cleanOcrText(SCAN);
  assert.ok(out.includes("go; and till"), "go ; → go;");
  assert.ok(out.includes('"I hope Mr. Bingley will like it, Lizzy."'), out);
});

test("O1 judul bab beruntun dan nomor bab dengan titik tidak ikut tergabung ke paragraf", () => {
  const out = ia.cleanOcrText("Isi bab satu\nmasih satu kalimat.\n\nCHAPTER III.\nOT all that Mrs.\nBennet could ask.");
  assert.deepEqual(out.split("\n\n"), ["Isi bab satu masih satu kalimat.", "CHAPTER III.", "OT all that Mrs. Bennet could ask."]);
});

const POEM = [
  "CHAPTER I.",
  "",
  "Shall I compare thee to a summer's day?",
  "Thou art more lovely and more temperate:",
  "Rough winds do shake the darling buds of May,",
  "And summer's lease hath all too short a date;",
  "",
  "A longer prose paragraph follows the poem and runs across a single long line of ordinary text that is well over fifty-four characters wide.",
].join("\n");

test("O3 regresi: puisi di teks bersih (tanpa cleanOcrText) tetap blok verse dengan baris utuh", () => {
  const blocks: Block[] = bb.buildReadableBlocks(POEM);
  const verse = blocks.find((b) => b.type === "verse");
  assert.ok(verse, JSON.stringify(blocks.map((b) => b.type)));
  assert.equal(verse!.text.split("\n").length, 4);
  assert.equal(blocks.find((b) => b.type === "paragraph")!.text.startsWith("A longer prose"), true);
  assert.equal(blocks[0].type, "heading");
});

test("O3 route teks: teks bersih tidak melewati cleanOcrText/joinOcrLines; hanya OCR yang digabung", () => {
  const route = read("app/api/gutenberg/text/route.ts");
  assert.match(route, /buildReadableBlocks\(ocr \? cleanOcrText\(raw\) : raw\)/);
  assert.match(route, /from "@\/lib\/book-blocks"/);
  assert.match(route, /return gutenbergTextResponse\(req\)/);
  const gut = read("lib/gutenberg-text-response.ts");
  assert.ok(!/cleanOcrText|joinOcrLines/.test(gut), "jalur Gutenberg/Gutendex tidak menyentuh pembersih OCR");
});

test("O4 format waktu baca: menit, jam, dan jam+menit", () => {
  assert.equal(rt.formatReadingTime(12), "± 12 menit baca");
  assert.equal(rt.formatReadingTime(0), "± 1 menit baca");
  assert.equal(rt.formatReadingTime(59), "± 59 menit baca");
  assert.equal(rt.formatReadingTime(60), "± 1 jam baca");
  assert.equal(rt.formatReadingTime(120), "± 2 jam baca");
  assert.equal(rt.formatReadingTime(643), "± 10 jam 43 menit baca");
  assert.equal(rt.formatReadingTime(Number.NaN), "± 1 menit baca");
});

test("O4 header pembaca: label Indonesia, tanpa 'Ask AI Companion' dan 'Est:'", () => {
  const td = read("components/reader/TextDisplay.tsx");
  assert.ok(!/Ask AI Companion|Est: /.test(td));
  assert.match(td, /formatReadingTime\(readingTimeMinutes\)/);
  assert.match(td, /Tanya soal bacaan/);
  assert.ok(!/Ask AI Companion/.test(read("app/(dashboard)/help/page.tsx")));
});

console.log(`\n${passed} lulus, 0 gagal`);
