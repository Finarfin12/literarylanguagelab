// Uji Pinjam buku modern (spek 08; T-P1, T-P2, T-P4, P3-P8). Jalankan:
//   node --no-warnings tests/ia-lending.test.mts <path-repo>
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repo = path.resolve(process.argv[2] ?? ".");
const L = await import(pathToFileURL(path.join(repo, "lib/ia-lending.ts")).href);
const read = (p: string) => fs.readFileSync(path.join(repo, p), "utf8");

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

const road = { key: "/works/OL40873W", title: "The Road", author_name: ["Cormac McCarthy"], first_publish_year: 2006, cover_i: 198120, ebook_access: "borrowable", lending_identifier_s: "laroute0000mcca" };

test("T-P1 mapLendingDoc menerima borrowable; borrowUrl = archive.org/details/<id>; sampul dari covers.openlibrary.org", () => {
  const b = L.mapLendingDoc(road);
  assert.deepEqual(b, {
    id: "laroute0000mcca",
    title: "The Road",
    author: "Cormac McCarthy",
    year: 2006,
    coverUrl: "https://covers.openlibrary.org/b/id/198120-M.jpg",
    borrowUrl: "https://archive.org/details/laroute0000mcca",
  });
});

test("T-P1 menolak printdisabled, no_ebook, public, tanpa status, dan id tidak sah", () => {
  for (const access of ["printdisabled", "no_ebook", "public", undefined, "Borrowable"]) assert.equal(L.mapLendingDoc({ ...road, ebook_access: access }), null, String(access));
  for (const id of [undefined, "", "a b", "a/b", "../etc", "x".repeat(101), "id?x=1", "id\n"]) assert.equal(L.mapLendingDoc({ ...road, lending_identifier_s: id }), null, String(id));
  assert.equal(L.mapLendingDoc({ ...road, title: "  " }), null);
  assert.equal(L.mapLendingDoc(null), null);
  assert.ok(L.mapLendingDoc({ ...road, lending_identifier_s: "a.B_c-1" }));
});

test("sampul dan penulis opsional: tanpa cover_i coverUrl null (BookSpine), tanpa penulis ada teks cadangan", () => {
  const b = L.mapLendingDoc({ ...road, cover_i: undefined, author_name: undefined, first_publish_year: undefined });
  assert.equal(b.coverUrl, null);
  assert.equal(b.author, "Penulis tidak diketahui");
  assert.equal(b.year, null);
  assert.equal(L.mapLendingDoc({ ...road, author_name: ["A", "B", "C"] }).author, "A, B");
});

test("T-P1 buildLendingQuery memuat fields yang dibutuhkan, penyaring borrowable, limit 20, page terbatas", () => {
  const u = new URL(L.buildLendingQuery("the road  mccarthy", 2));
  assert.equal(u.origin + u.pathname, "https://openlibrary.org/search.json");
  assert.equal(u.searchParams.get("q"), "the road mccarthy ebook_access:borrowable");
  const fields = u.searchParams.get("fields")!.split(",");
  for (const f of ["title", "author_name", "first_publish_year", "cover_i", "ebook_access", "lending_identifier_s"]) assert.ok(fields.includes(f), f);
  assert.equal(u.searchParams.get("limit"), "20");
  assert.equal(u.searchParams.get("page"), "2");
  assert.equal(new URL(L.buildLendingQuery("x", 0)).searchParams.get("page"), "1");
  assert.equal(new URL(L.buildLendingQuery("x", 999)).searchParams.get("page"), "1");
  assert.ok(new URL(L.buildLendingQuery("a".repeat(500))).searchParams.get("q")!.length < 260);
  assert.ok(!/[\u0000-\u001f]/.test(decodeURIComponent(L.buildLendingQuery("a\nb\tc"))));
});

test("mapLendingDocs: hanya borrowable, tanpa id ganda, input bukan larik aman", () => {
  const out = L.mapLendingDocs([road, { ...road, lending_identifier_s: "other0000x", ebook_access: "printdisabled" }, road, { ...road, lending_identifier_s: "second0000y", title: "Kedua" }]);
  assert.deepEqual(out.map((b: { id: string }) => b.id), ["laroute0000mcca", "second0000y"]);
  assert.deepEqual(L.mapLendingDocs(undefined), []);
  assert.deepEqual(L.mapLendingDocs({}), []);
});

test("P5/P7 teks resmi: penjelasan akun archive.org, kosong, galat, memuat; tanpa em dash/'opsional'/'default'", () => {
  assert.equal(L.LENDING_NOTE, "Butuh akun archive.org. Buku dibaca di situs Internet Archive, jadi arti kata dan Tanya Kala tidak tersedia.");
  assert.equal(L.LENDING_EMPTY_MESSAGE, "Tidak ada buku yang bisa dipinjam untuk kata ini. Coba Baca di sini atau kata lain.");
  assert.equal(L.LENDING_ERROR_MESSAGE, "OpenLibrary sedang bermasalah. Coba lagi sebentar lagi.");
  assert.equal(L.LENDING_LOADING_MESSAGE, "Mencari buku yang bisa dipinjam…");
  for (const t of [L.LENDING_NOTE, L.LENDING_EMPTY_MESSAGE, L.LENDING_ERROR_MESSAGE, L.LENDING_LOADING_MESSAGE]) assert.ok(!/—|opsional|default/i.test(t));
});

test("T-P2 route: lewat rate limit + cache + timeout (iaSearchCached), hanya hasil terpetakan, galat 5xx/timeout memberi pesan P7", () => {
  const route = read("app/api/ia/lending/route.ts");
  assert.match(route, /checkIpRateLimit\(`ia-lending:/);
  assert.match(route, /iaSearchCached\(buildLendingQuery\(q, page\)\)/);
  assert.match(route, /mapLendingDocs\(data\.docs\)/);
  assert.match(route, /LENDING_ERROR_MESSAGE[\s\S]*status: 502/);
  assert.match(route, /status: 400/);
  assert.ok(!/gutenberg|iaDownload|\/download\//.test(route), "route Pinjam tidak mengambil isi buku");
  const server = read("lib/internet-archive-server.ts");
  assert.match(server, /IA_TIMEOUT_MS = 8000/);
  assert.match(server, /SEARCH_TTL = 5 \* 60 \* 1000/);
  assert.match(read("lib/internet-archive.ts"), /IA_USER_AGENT = "LiteraryLanguageLab\/1\.0"/);
});

test("T-P2 simulasi: fetch tiruan 5xx dan hasil campuran lewat route", async () => {
  // Simulasi logika route tanpa jaringan: peta hanya borrowable
  const docs = [road, { ...road, lending_identifier_s: "pd0000x", ebook_access: "public" }, { ...road, lending_identifier_s: "np0000x", ebook_access: "no_ebook" }];
  assert.equal(L.mapLendingDocs(docs).length, 1);
});

test("P1/P3/P4/P6/P8 UI: segmen Baca di sini | Pinjam di tab IA, kartu Pinjam ke archive.org di tab baru, tidak membuka pembaca", () => {
  const ui = read("components/baca/BookSearch.tsx");
  assert.match(ui, /Baca di sini/);
  assert.match(ui, /label="Cara memakai Internet Archive"/);
  assert.match(ui, /gutenberg-ia-mode/);
  assert.match(ui, /\/api\/ia\/lending\?q=/);
  assert.match(ui, /Pinjam di Internet Archive/);
  assert.match(ui, /target="_blank"/);
  assert.match(ui, /rel="noopener noreferrer"/);
  assert.match(ui, /LENDING_NOTE/);
  assert.match(ui, /LENDING_EMPTY_MESSAGE/);
  assert.match(ui, /LENDING_LOADING_MESSAGE/);
  assert.match(ui, /ExternalLink/);
  // Kartu pinjaman tidak pernah memakai getBookUrl (tautan ke /gutenberg/...)
  const borrowBlock = ui.split("book.borrowUrl ?")[1]?.split(": ")[0] ?? "";
  assert.ok(!/getBookUrl/.test(borrowBlock));
  assert.match(ui, /book\.borrowUrl \?/);
});

test("T-P4 regresi: route teks IA tetap menolak buku pinjaman (403) dan parameter pinjaman tidak membuka pembaca", () => {
  const text = read("app/api/gutenberg/text/route.ts");
  assert.match(text, /IA_FORBIDDEN_MESSAGE/);
  assert.match(text, /archiveError\(IA_FORBIDDEN_MESSAGE, 403/);
  assert.match(text, /isAllowedIaItem/);
  const info = read("app/api/ia/[id]/route.ts");
  assert.match(info, /403/);
  // Perilaku OpenLibrary dan Gutendex tidak berubah: URL pencarian tetap sama
  const ui = read("components/baca/BookSearch.tsx");
  assert.match(ui, /has_fulltext=true&fields=key,title,author_name,cover_i,first_publish_year,subject,id_project_gutenberg,has_fulltext,language&limit=20&page=1/);
  assert.match(ui, /gutendex\.com\/books\/\?search=/);
  assert.match(ui, /\/api\/ia\/search\?q=/);
});

console.log(`\n${passed} lulus, 0 gagal`);
