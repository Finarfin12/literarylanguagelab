// Sampul buku per sumber (A4 fase K0). Murni, tanpa jaringan. Sampul yang gagal dimuat diganti BookSpine oleh komponen BookCover.

/** Sampul Project Gutenberg (dicek 200 image/jpeg untuk 1661 dan 1342). Hanya id angka. */
export function gutenbergCoverUrl(id: string | number | null | undefined): string | null {
  const s = String(id ?? "").trim();
  return /^\d{1,9}$/.test(s) ? `https://www.gutenberg.org/cache/epub/${s}/pg${s}.cover.medium.jpg` : null;
}

/** Sampul Internet Archive dari identifier item. */
export function iaCoverUrl(identifier: string | null | undefined): string | null {
  const s = (identifier ?? "").trim();
  return /^[A-Za-z0-9._-]{1,100}$/.test(s) ? `https://archive.org/services/img/${s}` : null;
}

/** Sampul OpenLibrary dari cover_i. */
export function openLibraryCoverUrl(coverId: number | null | undefined): string | null {
  return Number.isInteger(coverId) && (coverId as number) > 0 ? `https://covers.openlibrary.org/b/id/${coverId}-M.jpg` : null;
}

/**
 * Sampul dari kunci bacaan: "gutenberg_1661", "gutenberg_ia:<id>" atau "ia:<id>" (Internet Archive), atau id Gutenberg polos.
 * null bila kunci tidak dikenal.
 */
export function coverUrlForKey(key: string | null | undefined): string | null {
  const k = (key ?? "").trim();
  if (!k) return null;
  const rest = k.startsWith("gutenberg_") ? k.slice("gutenberg_".length) : k;
  if (rest.startsWith("ia:")) return iaCoverUrl(rest.slice(3));
  return gutenbergCoverUrl(rest);
}
