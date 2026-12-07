// Uji lib/internet-archive.ts dan pemasangan Internet Archive (A6; T-IA1, T-IA2, T-IA4). Jalankan:
//   node --no-warnings tests/internet-archive.test.mts <path-repo>
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repo = path.resolve(process.argv[2] ?? ".");
const ia = await import(pathToFileURL(path.join(repo, "lib/internet-archive.ts")).href);
const read = (p: string) => fs.readFileSync(path.join(repo, p), "utf8");

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

// Bentuk metadata mengikuti contoh nyata yang diuji koordinator (disederhanakan; bukan salinan respons)
const gutenbergItem = { metadata: { mediatype: "texts", collection: ["gutenberg", "folkscanomy"], language: "eng", "possible-copyright-status": "NOT_IN_COPYRIGHT" } };
const scannedItem = { metadata: { mediatype: "texts", collection: ["americana", "library_of_congress"], language: ["eng"], "possible-copyright-status": "NOT_IN_COPYRIGHT" } };
const modernLoan = { metadata: { mediatype: "texts", collection: ["inlibrary", "internetarchivebooks", "printdisabled"], language: "eng" } };
const modernBwb = { metadata: { mediatype: "texts", collection: "internetarchivebooks", language: "eng", "possible-copyright-status": "NOT_IN_COPYRIGHT" } };
const noStatus = { metadata: { mediatype: "texts", collection: ["opensource"], language: "eng" } };

test("T-IA1 query memuat penyaring IA2 (texts, Inggris, gutenberg ATAU NOT_IN_COPYRIGHT, kecualikan koleksi pinjaman)", () => {
  const q = ia.buildIaQuery("pride and prejudice");
  assert.match(q, /mediatype:texts/);
  assert.match(q, /language:\(eng OR English\)/);
  assert.match(q, /\(collection:gutenberg OR possible-copyright-status:NOT_IN_COPYRIGHT\)/);
  assert.match(q, /NOT collection:\(inlibrary OR printdisabled OR internetarchivebooks OR lendinglibrary\)/);
  assert.match(q, /title:\(pride and prejudice\) OR creator:\(pride and prejudice\)/);
});

test("kata kunci dibersihkan dari sintaks Lucene (tidak bisa menyisipkan penyaring atau operator)", () => {
  const q = ia.buildIaQuery('x" OR collection:inlibrary) -mediatype:texts');
  assert.ok(!/OR collection:inlibrary\)/.test(q.split("AND mediatype")[0]), q);
  assert.equal(ia.sanitizeIaTerms('a:b (c) "d" AND e*'), "a b c d e");
  assert.equal(ia.buildIaQuery("  :::  "), null);
  assert.equal(ia.buildIaQuery(""), null);
  assert.ok(ia.sanitizeIaTerms("x".repeat(500)).length <= 120);
});

test("T-IA1 isAllowedIaItem: lolos untuk gutenberg dan NOT_IN_COPYRIGHT; menolak pinjaman, internetarchivebooks, dan tanpa status", () => {
  assert.equal(ia.isAllowedIaItem(gutenbergItem), true);
  assert.equal(ia.isAllowedIaItem(scannedItem), true);
  assert.equal(ia.isAllowedIaItem(modernLoan), false);
  assert.equal(ia.isAllowedIaItem(modernBwb), false); // NOT_IN_COPYRIGHT pun ditolak bila koleksi pinjaman
  assert.equal(ia.isAllowedIaItem(noStatus), false);
  assert.equal(ia.isAllowedIaItem({ metadata: { ...gutenbergItem.metadata, collection: ["gutenberg", "lendinglibrary"] } }), false);
  assert.equal(ia.isAllowedIaItem({ metadata: { ...gutenbergItem.metadata, mediatype: "movies" } }), false);
  assert.equal(ia.isAllowedIaItem({ metadata: { ...gutenbergItem.metadata, language: "fre" } }), false);
  assert.equal(ia.isAllowedIaItem({ metadata: { mediatype: "texts", collection: "gutenberg" } }), true); // bahasa tak tercatat tidak menolak
  assert.equal(ia.isAllowedIaItem({}), false);
  assert.equal(ia.isAllowedIaItem(null), false);
});

test("T-IA1 pickTextFile: .txt bersih sebelum _djvu.txt; hanya OCR bila tidak ada pilihan lain; tidak ada → null", () => {
  const clean = ia.pickTextFile([
    { name: "pandp12_djvu.txt", format: "DjVuTXT", size: "900000" },
    { name: "pandp12.txt", format: "Text", size: "700000" },
    { name: "pandp12_meta.txt", format: "Text", size: "100" },
    { name: "pandp12.pdf", format: "Text PDF", size: "9" },
  ]);
  assert.deepEqual(clean, { name: "pandp12.txt", ocr: false });
  const scanned = ia.pickTextFile([{ name: "x.pdf", format: "Text PDF" }, { name: "prideprejudice00aust_djvu.txt", format: "DjVuTXT", size: "500" }]);
  assert.deepEqual(scanned, { name: "prideprejudice00aust_djvu.txt", ocr: true });
  assert.equal(ia.pickTextFile([{ name: "a.pdf" }, { name: "b.epub" }]), null);
  assert.equal(ia.pickTextFile([]), null);
  assert.equal(ia.pickTextFile(null), null);
  // beberapa .txt bersih: yang terbesar; nama berisi jalur ditolak
  assert.equal(ia.pickTextFile([{ name: "a.txt", format: "Text", size: 10 }, { name: "b.txt", format: "Text", size: 99 }]).name, "b.txt");
  assert.equal(ia.pickTextFile([{ name: "../etc.txt", format: "Text" }]), null);
});

test("T-IA1 cleanOcrText: kata terpotong digabung, nomor halaman dan judul halaman dibuang, spasi dirapatkan", () => {
  assert.equal(ia.cleanOcrText("the eigh-\nteenth century"), "the eighteenth century");
  assert.equal(ia.cleanOcrText("Awal.\n\nPREFACE. xvii\n\nLanjut."), "Awal.\n\nLanjut.");
  assert.equal(ia.cleanOcrText("Awal.\n\nxvii PREFACE.\n\nLanjut."), "Awal.\n\nLanjut.");
  assert.equal(ia.cleanOcrText("Awal.\n\n  42  \n\nLanjut."), "Awal.\n\nLanjut.");
  assert.equal(ia.cleanOcrText("Kata   dengan    spasi   ganda"), "Kata dengan spasi ganda");
  assert.equal(ia.cleanOcrText("a\r\nb"), "a b"); // O1: baris tunggal digabung jadi prosa
  // judul bab tidak dibuang (pemecah bab mengandalkannya)
  assert.ok(ia.cleanOcrText("CHAPTER 12\n\nIsi bab.").includes("CHAPTER 12"));
  assert.ok(ia.cleanOcrText("CHAPTER XII\n\nIsi.").includes("CHAPTER XII"));
  // judul berjalan yang berulang >= 4 kali dibuang, kalimat biasa tidak
  const running = Array.from({ length: 5 }, (_, i) => `Kalimat isi nomor ${i} yang panjang sekali supaya bukan judul.\n\nPRIDE AND PREJUDICE\n`).join("\n");
  const out = ia.cleanOcrText(running);
  assert.ok(!out.includes("PRIDE AND PREJUDICE"));
  assert.ok(out.includes("Kalimat isi nomor 3"));
  assert.equal(ia.cleanOcrText(""), "");
});

test("S1 huruf awal hias tidak hilang: 'M' + 'R. BENNET' → 'MR. BENNET'; penanda halaman satu huruf tetap dibuang", () => {
  assert.equal(ia.cleanOcrText("CHAPTER II.\n\nM\n\nR. BENNET was among the earliest."), "CHAPTER II.\n\nMR. BENNET was among the earliest.");
  assert.equal(ia.cleanOcrText("T\n\nHE sun rose over the hill."), "THE sun rose over the hill.");
  assert.equal(ia.cleanOcrText("I\n\nt is a truth universally acknowledged."), "It is a truth universally acknowledged.");
  // penanda halaman "I" sebelum judul bab atau kalimat berhuruf campur tidak digabung
  assert.equal(ia.cleanOcrText("Akhir halaman.\n\nI\n\nCHAPTER III.\n\nIsi bab."), "Akhir halaman.\n\nCHAPTER III.\n\nIsi bab.");
  assert.equal(ia.cleanOcrText("Akhir halaman.\n\nI\n\nThe next page begins here."), "Akhir halaman.\n\nThe next page begins here.");
  // angka satu digit tetap nomor halaman
  assert.equal(ia.cleanOcrText("Awal.\n\n7\n\nLanjut."), "Awal.\n\nLanjut.");
  // titik yatim di awal paragraf (huruf hias yang hilang di pindaian) dibuang
  assert.equal(ia.cleanOcrText("CHAPTER II.\n\n.   BENNET    was    among"), "CHAPTER II.\n\nBENNET was among");
  // ...kecuali teks sendiri memuat "Mr. Bennet": "MR" yang hilang dipulihkan
  assert.equal(ia.cleanOcrText("said Mr. Bennet once.\n\nCHAPTER II.\n\n.   BENNET    was    among"), "said Mr. Bennet once.\n\nCHAPTER II.\n\nMR. BENNET was among");
  // kalimat biasa yang diawali satu huruf kapital 'A' di dalam paragraf tidak tersentuh
  assert.equal(ia.cleanOcrText("A man came in.\n\nThen A stood up."), "A man came in.\n\nThen A stood up.");
});

test("mapIaDoc: kartu buku dengan id ia:, sampul services/img, penulis dan subjek dari larik atau teks", () => {
  const b = ia.mapIaDoc({ identifier: "prideandprejudic01342gut", title: "Pride and Prejudice", creator: ["Jane Austen"], subject: ["Fiction", "Love", "x", "y", "z", "w"] });
  assert.equal(b.id, "ia:prideandprejudic01342gut");
  assert.equal(b.coverUrl, "https://archive.org/services/img/prideandprejudic01342gut");
  assert.equal(b.author, "Jane Austen");
  assert.equal(b.subjects.length, 5);
  assert.equal(b.provider, "internetarchive");
  assert.equal(ia.mapIaDoc({ identifier: "a b", title: "x" }), null);
  assert.equal(ia.mapIaDoc({ identifier: "ok", title: "" }), null);
  assert.equal(ia.mapIaDoc({ identifier: "ok", title: ["Judul"], creator: "Seseorang" }).author, "Seseorang");
  assert.equal(ia.mapIaDoc({ identifier: "ok", title: "T" }).author, "Unknown");
});

test("IA3 urutan: koleksi gutenberg dulu, lalu unduhan terbanyak; stabil", () => {
  const docs = [
    { identifier: "a", collection: ["americana"], downloads: 9000 },
    { identifier: "b", collection: ["gutenberg"], downloads: 10 },
    { identifier: "c", collection: ["gutenberg"], downloads: 500 },
    { identifier: "d", collection: ["americana"], downloads: 9000 },
  ];
  assert.deepEqual(ia.rankIaDocs(docs).map((d: { identifier: string }) => d.identifier), ["c", "b", "a", "d"]);
  assert.equal(ia.IA_ROWS, 20);
});

test("validasi: identifier IA, URL unduhan hanya archive.org/download/<id>/<berkas>, id pembaca ia:", () => {
  assert.equal(ia.isValidIaId("prideandprejudic01342gut"), true);
  assert.equal(ia.isValidIaId("a_b-c.d"), true);
  for (const bad of ["", "a b", "a/b", "../x", "a..b", "x".repeat(101), "é", 5, null]) assert.equal(ia.isValidIaId(bad), false, String(bad));
  assert.equal(ia.iaDownloadUrl("abc", "pandp12.txt"), "https://archive.org/download/abc/pandp12.txt");
  assert.equal(ia.iaDownloadUrl("abc", "a b.txt"), "https://archive.org/download/abc/a%20b.txt");
  assert.equal(ia.iaDownloadUrl("abc", "../x"), null);
  assert.equal(ia.iaDownloadUrl("abc", "d/x"), null);
  assert.deepEqual(ia.parseIaDownloadUrl("https://archive.org/download/abc/pandp12.txt"), { id: "abc", file: "pandp12.txt" });
  assert.deepEqual(ia.parseIaDownloadUrl("https://ia800000.us.archive.org/download/abc/a%20b.txt"), { id: "abc", file: "a b.txt" });
  for (const bad of ["http://archive.org/download/abc/x.txt", "https://evil.com/download/abc/x.txt", "https://archive.org.evil.com/download/abc/x.txt", "https://archive.org/details/abc", "https://archive.org/download/abc/sub/x.txt", "https://archive.org/download/../x.txt", "bukan url"]) {
    assert.equal(ia.parseIaDownloadUrl(bad), null, bad);
  }
  assert.equal(ia.iaIdFromReaderId("ia:abc"), "abc");
  assert.equal(ia.iaIdFromReaderId("ia%3Aabc"), "abc");
  assert.equal(ia.iaIdFromReaderId("1342"), null);
  assert.equal(ia.iaIdFromReaderId("ia:a b"), null);
  assert.equal(ia.IA_NOTICE_OCR, "Teks hasil pindaian, mungkin ada salah ketik.");
});

test("T-IA2 route IA: rate limit, timeout 8 detik, cache, User-Agent generik tanpa data pribadi, galat ramah, 400/403", () => {
  const search = read("app/api/ia/search/route.ts");
  const meta = read("app/api/ia/[id]/route.ts");
  const server = read("lib/internet-archive-server.ts");
  for (const src of [search, meta]) assert.match(src, /checkIpRateLimit\(/);
  assert.match(search, /buildIaQuery\(q\)/);
  assert.match(search, /status: 400/);
  assert.match(search, /IA_ERROR_MESSAGE/);
  assert.match(search, /status: 502/);
  assert.match(meta, /isValidIaId\(id\)/);
  assert.match(meta, /status: 400/);
  assert.match(meta, /status: 403/);
  assert.match(meta, /isAllowedIaItem\(meta\)/);
  assert.match(meta, /iaDownloadUrl\(/);
  assert.match(server, /IA_TIMEOUT_MS = 8000/);
  assert.match(server, /5 \* 60 \* 1000/);
  assert.match(server, /60 \* 60 \* 1000/);
  assert.match(server, /User-Agent/);
  assert.equal(ia.IA_USER_AGENT, "LiteraryLanguageLab/1.0");
  assert.ok(!/@|mailto|email/i.test(ia.IA_USER_AGENT));
  assert.equal(ia.IA_ERROR_MESSAGE, "Internet Archive sedang bermasalah. Coba OpenLibrary atau Gutendex.");
  // route text: IA dicek ulang (URL manual pun ditolak) dan OCR dibersihkan
  const text = read("app/api/gutenberg/text/route.ts");
  assert.match(text, /parseIaDownloadUrl\(sourceUrl\)/);
  assert.match(text, /isAllowedIaItem\(meta\)/);
  assert.match(text, /cleanOcrText\(raw\)/);
  assert.match(text, /archiveError\(IA_FORBIDDEN_MESSAGE, 403/);
  assert.match(text, /return gutenbergTextResponse\(req\)/);
  assert.ok(text.indexOf("parseIaDownloadUrl(sourceUrl)") < text.indexOf("return gutenbergTextResponse(req)"));
});

test("IA1/IA8/T-IA4 halaman Buku klasik: tab Internet Archive menggantikan Gutenberg (server); OpenLibrary dan Gutendex tidak berubah", () => {
  const page = read("components/baca/BookSearch.tsx");
  assert.ok(!page.includes("Gutenberg (server)"), "teks lama masih ada");
  assert.ok(!/"server"\s*\)/.test(page.replace('saved === "server"', "")), "tab server masih ada");
  assert.match(page, /type SearchProvider = "openlibrary" \| "gutendex" \| "internetarchive"/);
  assert.match(page, /saved === "server" \|\| saved === "internetarchive"/); // localStorage lama dipetakan
  assert.match(page, /\/api\/ia\/search\?q=/);
  assert.match(page, /Internet Archive/);
  // panggilan OpenLibrary dan Gutendex identik dengan sebelumnya
  assert.match(page, /https:\/\/openlibrary\.org\/search\.json\?q=\$\{encodeURIComponent\(query\)\}&has_fulltext=true&fields=key,title,author_name,cover_i,first_publish_year,subject,id_project_gutenberg,has_fulltext,language&limit=20&page=1/);
  assert.match(page, /https:\/\/gutendex\.com\/books\/\?search=\$\{encodeURIComponent\(query\)\}&page=1/);
  const old = read("app/api/gutenberg/search/route.ts");
  assert.match(old, /@deprecated/);
});

test("IA4/IA5/IA9 pembaca: id ia:, pemberitahuan OCR, jalur Gutenberg lama utuh", () => {
  const page = read("app/(dashboard)/gutenberg/[id]/page.tsx") + read("components/reader/useGutenbergBook.ts");
  assert.match(page, /iaIdFromReaderId\(gutenbergId\)/);
  assert.match(page, /IA_NOTICE_OCR/);
  assert.match(page, /\/api\/ia\//);
  assert.match(page, /cache\/epub\/\$\{gutenbergId\}\/pg\$\{gutenbergId\}\.txt/); // URL Gutenberg lama
  assert.match(page, /role="note"/);
});

console.log(`\n${passed} lulus, 0 gagal`);
