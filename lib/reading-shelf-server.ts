// Pemulihan judul Rak bacaan di server (A4 K0): baris reading_sessions lama bisa menyimpan placeholder ("Unknown Title").
// Untuk buku Gutenberg yang judulnya masih placeholder, ambil "Title:" dan "Author:" dari awal teks Project Gutenberg
// (Range 8 KB, batas 3 detik, maksimal 4 buku). Gagal = tetap memakai judul dari kunci sumber. Tidak menulis ke database.
import { isPlaceholderMeta, parseGutenbergHeader } from "./book-blocks.ts";
import { shelfHref, type ShelfBook } from "./reading-shelf.ts";

export async function healShelfMeta(books: ShelfBook[], fetchImpl: typeof fetch = fetch): Promise<ShelfBook[]> {
  const todo = books.filter((b) => b.needsMeta && /^gutenberg_\d+$/.test(b.id)).slice(0, 4);
  if (todo.length === 0) return books;
  const healed = new Map<string, { title: string; author: string | null }>();
  await Promise.all(
    todo.map(async (b) => {
      const gid = b.id.slice("gutenberg_".length);
      try {
        const res = await fetchImpl(`https://www.gutenberg.org/cache/epub/${gid}/pg${gid}.txt`, {
          headers: { Range: "bytes=0-8191", Accept: "text/plain" },
          signal: AbortSignal.timeout(3000),
        });
        if (!res.ok) return;
        const h = parseGutenbergHeader(await res.text());
        if (!isPlaceholderMeta(h.title)) healed.set(b.id, { title: h.title as string, author: isPlaceholderMeta(h.author) ? null : h.author });
      } catch {
        // tanpa jaringan atau timeout: tetap judul dari kunci
      }
    }),
  );
  return books.map((b) => {
    const h = healed.get(b.id);
    if (!h) return b;
    return { ...b, title: h.title, author: h.author, needsMeta: false, href: shelfHref(b.id.slice("gutenberg_".length), null, h.title, h.author) };
  });
}
