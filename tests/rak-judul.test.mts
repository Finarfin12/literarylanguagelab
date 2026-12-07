// Uji judul buku dari Rak bacaan (bug "Unknown Title"): href rak membawa judul, cadangan header Gutenberg, pemulihan cache. Jalankan:
//   node --no-warnings tests/rak-judul.test.mts <path-repo>
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repo = path.resolve(process.argv[2] ?? ".");
const bb = await import(pathToFileURL(path.join(repo, "lib/book-blocks.ts")).href);
const shelf = await import(pathToFileURL(path.join(repo, "lib/reading-shelf.ts")).href);
const read = (p: string) => fs.readFileSync(path.join(repo, p), "utf8");

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

const PG1661 = [
  "﻿The Project Gutenberg eBook of The Adventures of Sherlock Holmes",
  "",
  "This ebook is for the use of anyone anywhere in the United States and",
  "most other parts of the world at no cost and with almost no restrictions",
  "",
  "Title: The Adventures of Sherlock Holmes",
  "",
  "Author: Arthur Conan Doyle",
  "",
  "Release date: November 29, 2002 [eBook #1661]",
  "Language: English",
  "",
  "*** START OF THE PROJECT GUTENBERG EBOOK THE ADVENTURES OF SHERLOCK HOLMES ***",
  "",
  "Title: bukan header, ini isi buku",
].join("\r\n");

test("parser header PG (pg1661): Title dan Author terbaca, isi buku setelah START tidak ikut", () => {
  assert.deepEqual(bb.parseGutenbergHeader(PG1661), { title: "The Adventures of Sherlock Holmes", author: "Arthur Conan Doyle" });
});

test("judul yang berlanjut ke baris menjorok digabung; header tanpa Title/Author memberi null", () => {
  const multi = "Title: A Very Long Title\n   That Continues Here\n\nAuthor: Jane Austen\n\n*** START OF THE PROJECT ***";
  assert.deepEqual(bb.parseGutenbergHeader(multi), { title: "A Very Long Title That Continues Here", author: "Jane Austen" });
  assert.deepEqual(bb.parseGutenbergHeader("hanya teks biasa tanpa header"), { title: null, author: null });
  assert.deepEqual(bb.parseGutenbergHeader(""), { title: null, author: null });
});

test("placeholder dikenali: Unknown Title, Unknown Author, Loading..., kosong; judul asli bukan placeholder", () => {
  for (const p of ["Unknown", "Unknown Title", "Unknown Author", "Loading...", "Project Gutenberg", "", "  ", null, undefined]) assert.equal(bb.isPlaceholderMeta(p), true, String(p));
  assert.equal(bb.isPlaceholderMeta("The Adventures of Sherlock Holmes"), false);
});

test("href rak bacaan membawa ?title= dan ?author= (di-encode); teks Library tanpa query", () => {
  const rows = [
    { source_key: "gutenberg_1661", source_title: "The Adventures of Sherlock Holmes", source_author: "Arthur Conan Doyle", last_active_at: "2026-12-05T10:00:00Z", progress_pct: 20 },
    { text_id: "abc", texts: { title: "The Happy Prince", author: "Oscar Wilde" }, last_active_at: "2026-12-05T09:00:00Z", progress_pct: 40 },
  ];
  const [pg, lib] = shelf.buildReadingShelf(rows);
  assert.equal(pg.href, "/gutenberg/1661?title=The%20Adventures%20of%20Sherlock%20Holmes&author=Arthur%20Conan%20Doyle");
  assert.equal(lib.href, "/read/abc");
  const u = new URL(pg.href, "http://x");
  assert.equal(u.searchParams.get("title"), "The Adventures of Sherlock Holmes");
  assert.equal(u.searchParams.get("author"), "Arthur Conan Doyle");
  assert.equal(shelf.shelfHref("2701", null, "Moby-Dick; or, The Whale", null), "/gutenberg/2701?title=Moby-Dick%3B%20or%2C%20The%20Whale");
});

test("route teks mengembalikan title dan author dari header (dan mode meta=1 hanya awal berkas); /api/gutenberg/[id] berbatas 5 detik", () => {
  const route = read("lib/gutenberg-text-response.ts");
  assert.match(read("lib/gutenberg-text-validation.ts"), /parseGutenbergHeader/);
  assert.match(route, /title: header\.title, author: header\.author/);
  assert.match(route, /meta"\) === "1"/);
  assert.match(read("lib/gutenberg-fetch.ts"), /Range: "bytes=0-8191"/);
  assert.match(read("app/api/gutenberg/[id]/route.ts"), /abort\(\), 5000\)/);
});

test("pembaca: pemulihan urut parameter rak, Gutendex, lalu header teks; placeholder dari cache dipulihkan; header dipakai bila meta kosong", () => {
  const page = read("app/(dashboard)/gutenberg/[id]/page.tsx") + read("components/reader/useGutenbergBook.ts");
  assert.match(page, /fetchMetaFromHeader/);
  assert.match(page, /resolveMeta = async/);
  assert.match(page, /paramTitle \? \{ title: paramTitle, author: paramAuthor \|\| meta\.author \} : await resolveMeta\(\)/);
  assert.match(page, /isPlaceholder\(typeof data\.title/);
  assert.match(page, /isPlaceholderMeta/);
  const heal = page.split("if (isPlaceholder(meta.title))")[1].slice(0, 600);
  assert.match(heal, /save\(/, "hasil pemulihan disimpan kembali ke cache");
});

test("Beranda: tautan Lanjutkan membaca juga membawa judul dan penulis (shelfHref)", () => {
  const dash = read("app/(dashboard)/dashboard/page.tsx");
  assert.match(dash, /shelfHref\(gutenbergId, s\.text_id, title, author \?\? null\)/);
  assert.ok(!dash.includes("href: gutenbergId ? `/gutenberg/${gutenbergId}`"));
});

console.log(`\n${passed} lulus, 0 gagal`);
