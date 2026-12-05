// Uji sampul dan judul Rak bacaan (A4 K0): placeholder tidak tersimpan dan tidak tampil, URL sampul per sumber, fallback onError. Jalankan:
//   node --no-warnings tests/rak-sampul.test.mts <path-repo>
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repo = path.resolve(process.argv[2] ?? ".");
const bb = await import(pathToFileURL(path.join(repo, "lib/book-blocks.ts")).href);
const cv = await import(pathToFileURL(path.join(repo, "lib/book-cover.ts")).href);
const shelf = await import(pathToFileURL(path.join(repo, "lib/reading-shelf.ts")).href);
const server = await import(pathToFileURL(path.join(repo, "lib/reading-shelf-server.ts")).href);
const read = (p: string) => fs.readFileSync(path.join(repo, p), "utf8");

let passed = 0;
async function test(name: string, fn: () => void | Promise<void>) {
  await fn();
  passed++;
  console.log(`ok - ${name}`);
}

await test("placeholder tidak pernah ditulis ke reading_sessions (cleanSourceMeta)", () => {
  assert.deepEqual(bb.cleanSourceMeta("Unknown Title", "Unknown Author"), {});
  assert.deepEqual(bb.cleanSourceMeta("Loading...", "Project Gutenberg"), {});
  assert.deepEqual(bb.cleanSourceMeta("Unknown", ""), {});
  assert.deepEqual(bb.cleanSourceMeta("The Adventures of Sherlock Holmes", "Unknown Author"), { source_title: "The Adventures of Sherlock Holmes" });
  assert.deepEqual(bb.cleanSourceMeta("The Adventures of Sherlock Holmes", "Arthur Conan Doyle"), { source_title: "The Adventures of Sherlock Holmes", source_author: "Arthur Conan Doyle" });
  assert.deepEqual(bb.cleanSourceMeta(null, 5), {});
  assert.equal(bb.cleanSourceMeta("x".repeat(400), "a").source_title!.length, 300);
  assert.match(read("app/api/reading/heartbeat/route.ts"), /cleanSourceMeta\(title, author\)/);
});

await test("rak tidak menampilkan 'Unknown': judul dari kunci sumber, penulis kosong, needsMeta menyala", () => {
  const [b] = shelf.buildReadingShelf([{ source_key: "gutenberg_1661", source_title: "Unknown Title", source_author: "Unknown Author", last_active_at: "2026-12-05T10:00:00Z", progress_pct: 10 }]);
  assert.equal(b.title, "Buku Gutenberg 1661");
  assert.equal(b.author, null);
  assert.equal(b.needsMeta, true);
  assert.ok(!/Unknown/.test(JSON.stringify(b)));
  const real = shelf.buildReadingShelf([{ source_key: "gutenberg_1661", source_title: "The Adventures of Sherlock Holmes", source_author: "Unknown Author", last_active_at: "2026-12-05T10:00:00Z", progress_pct: 10 }])[0];
  assert.equal(real.title, "The Adventures of Sherlock Holmes");
  assert.equal(real.author, null);
  assert.equal(real.needsMeta, false);
});

await test("healShelfMeta memulihkan dari header PG (fetch tiruan) dan memperbarui href; gagal tetap tanpa Unknown", async () => {
  const books = shelf.buildReadingShelf([
    { source_key: "gutenberg_1661", source_title: "Unknown Title", last_active_at: "2026-12-05T10:00:00Z" },
    { source_key: "gutenberg_84", source_title: "Frankenstein", source_author: "Mary Shelley", last_active_at: "2026-12-05T09:00:00Z" },
  ]);
  const fake = (async (url: string) => {
    assert.match(String(url), /cache\/epub\/1661\/pg1661\.txt/);
    return new Response("Title: The Adventures of Sherlock Holmes\r\n\r\nAuthor: Arthur Conan Doyle\r\n\r\n*** START OF THE PROJECT");
  }) as unknown as typeof fetch;
  const healed = await server.healShelfMeta(books, fake);
  assert.equal(healed[0].title, "The Adventures of Sherlock Holmes");
  assert.equal(healed[0].author, "Arthur Conan Doyle");
  assert.equal(healed[0].needsMeta, false);
  assert.match(healed[0].href, /title=The%20Adventures%20of%20Sherlock%20Holmes&author=Arthur%20Conan%20Doyle/);
  assert.equal(healed[1].title, "Frankenstein");
  const down = (async () => { throw new Error("offline"); }) as unknown as typeof fetch;
  const failed = await server.healShelfMeta(books, down);
  assert.equal(failed[0].title, "Buku Gutenberg 1661");
  const notOk = (async () => new Response("", { status: 404 })) as unknown as typeof fetch;
  assert.equal((await server.healShelfMeta(books, notOk))[0].title, "Buku Gutenberg 1661");
});

await test("URL sampul per sumber: Gutenberg, Internet Archive, OpenLibrary; kunci tak sah null", () => {
  assert.equal(cv.gutenbergCoverUrl(1661), "https://www.gutenberg.org/cache/epub/1661/pg1661.cover.medium.jpg");
  assert.equal(cv.gutenbergCoverUrl("1342"), "https://www.gutenberg.org/cache/epub/1342/pg1342.cover.medium.jpg");
  assert.equal(cv.gutenbergCoverUrl("12x"), null);
  assert.equal(cv.gutenbergCoverUrl("../1"), null);
  assert.equal(cv.iaCoverUrl("prideprejudice00aust"), "https://archive.org/services/img/prideprejudice00aust");
  assert.equal(cv.iaCoverUrl("a b"), null);
  assert.equal(cv.openLibraryCoverUrl(198120), "https://covers.openlibrary.org/b/id/198120-M.jpg");
  assert.equal(cv.openLibraryCoverUrl(0), null);
  assert.equal(cv.coverUrlForKey("gutenberg_1661"), "https://www.gutenberg.org/cache/epub/1661/pg1661.cover.medium.jpg");
  assert.equal(cv.coverUrlForKey("gutenberg_ia:prideprejudice00aust"), "https://archive.org/services/img/prideprejudice00aust");
  assert.equal(cv.coverUrlForKey("ia:abc"), "https://archive.org/services/img/abc");
  assert.equal(cv.coverUrlForKey(""), null);
  assert.equal(cv.coverUrlForKey("zzz"), null);
  assert.equal(shelf.buildReadingShelf([{ source_key: "gutenberg_1342", source_title: "Pride and Prejudice", last_active_at: "2026-12-05T10:00:00Z" }])[0].coverUrl, "https://www.gutenberg.org/cache/epub/1342/pg1342.cover.medium.jpg");
});

await test("BookCover: ukuran tetap, lazy, alt = judul, onError memakai BookSpine; dipakai di rak, Beranda, dan hasil pencarian", () => {
  const c = read("components/baca/BookCover.tsx");
  assert.match(c, /loading="lazy"/);
  assert.match(c, /alt=\{title\}/);
  assert.match(c, /onError=\{\(\) => setFailed\(true\)\}/);
  assert.match(c, /BookSpine/);
  assert.match(c, /w-14 h-\[84px\]/);
  assert.match(c, /w-20 h-28/);
  for (const f of ["components/baca/RakBacaan.tsx", "components/baca/BookSearch.tsx", "app/(dashboard)/dashboard/page.tsx"]) assert.match(read(f), /<BookCover /, f);
  assert.match(read("components/baca/BookSearch.tsx"), /gutenbergCoverUrl\(book\.id\)/);
  assert.match(read("app/(dashboard)/baca/page.tsx"), /healShelfMeta/);
});

console.log(`\n${passed} lulus, 0 gagal`);
