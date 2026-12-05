// Pinjam buku modern lewat Internet Archive (spek 08, P1-P8). Status pinjam diambil dari OpenLibrary (ebook_access = borrowable),
// peminjaman terjadi di archive.org. Aplikasi TIDAK pernah menampilkan isi buku pinjaman. Fungsi murni, diuji unit.

export const LENDING_ROWS = 20;
export const LENDING_ERROR_MESSAGE = "OpenLibrary sedang bermasalah. Coba lagi sebentar lagi.";
export const LENDING_EMPTY_MESSAGE = "Tidak ada buku yang bisa dipinjam untuk kata ini. Coba Baca di sini atau kata lain.";
export const LENDING_LOADING_MESSAGE = "Mencari buku yang bisa dipinjam…";
export const LENDING_NOTE = "Butuh akun archive.org. Buku dibaca di situs Internet Archive, jadi arti kata dan Tanya Kala tidak tersedia.";
export const LENDING_FIELDS = ["key", "title", "author_name", "first_publish_year", "cover_i", "ebook_access", "lending_identifier_s"];

/** Identifier item archive.org yang sah (juga mencegah karakter aneh masuk ke URL tujuan). */
export const LENDING_ID_RE = /^[A-Za-z0-9._-]{1,100}$/;

export interface LendingBook {
  /** lending_identifier_s */
  id: string;
  title: string;
  author: string;
  year: number | null;
  coverUrl: string | null;
  borrowUrl: string;
}

export interface LendingDoc {
  key?: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  ebook_access?: string;
  lending_identifier_s?: string;
}

/** URL search.json OpenLibrary untuk buku yang bisa dipinjam. q dipotong dan dibersihkan; page 1-200. */
export function buildLendingQuery(q: string, page = 1): string {
  const term = q.replace(/[\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 200);
  const p = Number.isInteger(page) && page >= 1 && page <= 200 ? page : 1;
  const params = [
    // Penyaring di sisi OpenLibrary supaya satu halaman berisi 20 buku yang benar-benar bisa dipinjam
    `q=${encodeURIComponent(`${term} ebook_access:borrowable`)}`,
    `fields=${LENDING_FIELDS.join(",")}`,
    `limit=${LENDING_ROWS}`,
    `page=${p}`,
  ];
  return `https://openlibrary.org/search.json?${params.join("&")}`;
}

/** null bila bukan borrowable atau identifier tidak sah (printdisabled, no_ebook, public, kosong). */
export function mapLendingDoc(doc: LendingDoc | null | undefined): LendingBook | null {
  if (!doc || doc.ebook_access !== "borrowable") return null;
  const id = doc.lending_identifier_s;
  if (typeof id !== "string" || !LENDING_ID_RE.test(id)) return null;
  const title = typeof doc.title === "string" ? doc.title.trim() : "";
  if (!title) return null;
  const author = Array.isArray(doc.author_name) && doc.author_name.length > 0 ? doc.author_name.slice(0, 2).join(", ") : "Penulis tidak diketahui";
  const cover = Number.isInteger(doc.cover_i) && (doc.cover_i as number) > 0 ? doc.cover_i : null;
  return {
    id,
    title,
    author,
    year: Number.isInteger(doc.first_publish_year) ? (doc.first_publish_year as number) : null,
    coverUrl: cover ? `https://covers.openlibrary.org/b/id/${cover}-M.jpg` : null,
    borrowUrl: `https://archive.org/details/${id}`,
  };
}

/** Peta hasil: hanya yang bisa dipinjam, tanpa id ganda. `scanned` = jumlah dokumen yang dilihat (untuk hasMore). */
export function mapLendingDocs(docs: unknown): LendingBook[] {
  if (!Array.isArray(docs)) return [];
  const seen = new Set<string>();
  const out: LendingBook[] = [];
  for (const d of docs) {
    const b = mapLendingDoc(d as LendingDoc);
    if (!b || seen.has(b.id)) continue;
    seen.add(b.id);
    out.push(b);
  }
  return out;
}
