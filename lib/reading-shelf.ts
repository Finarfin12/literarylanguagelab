// Rak bacaan (spek 12, T7): buku dan teks yang sedang dibaca, dari baris reading_sessions. Fungsi murni, tanpa akses database.
import { isPlaceholderMeta } from "./book-blocks.ts";
import { coverUrlForKey } from "./book-cover.ts";

export interface ShelfSessionRow {
  text_id?: string | null;
  source_key?: string | null;
  source_title?: string | null;
  source_author?: string | null;
  last_active_at?: string | null;
  progress_pct?: number | null;
  texts?: { title: string | null; author: string | null } | { title: string | null; author: string | null }[] | null;
}

export interface ShelfBook {
  id: string;
  href: string;
  title: string;
  author: string | null;
  lastActive: string | null;
  /** Persen 0..100, null bila posisi belum tercatat. */
  progress: number | null;
  /** Sampul asli per sumber (Gutenberg, Internet Archive); null = BookSpine. */
  coverUrl: string | null;
  /** Judul di baris sumber masih placeholder ("Unknown Title", ...): server memulihkannya dari header teks. */
  needsMeta: boolean;
}

/** Judul tampilan tanpa placeholder: dari kunci sumber bila judul kosong ("Buku Gutenberg 1661"). */
export function titleFromKey(gutenbergId: string | null): string {
  return gutenbergId && /^[0-9]+$/.test(gutenbergId) ? `Buku Gutenberg ${gutenbergId}` : "Teks tanpa judul";
}

/**
 * Tautan pembuka satu bacaan. Buku Gutenberg membawa ?title= dan ?author= (dari rak) supaya pembaca tidak bergantung pada
 * Gutendex untuk judulnya; teks Library dibuka lewat /read/[id] yang memuat judulnya sendiri.
 */
export function shelfHref(gutenbergId: string | null, textId: string | null, title: string, author: string | null): string {
  if (gutenbergId) {
    const q = [`title=${encodeURIComponent(title)}`];
    if (author) q.push(`author=${encodeURIComponent(author)}`);
    return `/gutenberg/${gutenbergId}?${q.join("&")}`;
  }
  return `/read/${textId}`;
}

/**
 * Satu entri per bacaan, yang terakhir dibuka lebih dulu. Buku Gutenberg membuka /gutenberg/[id]
 * (pembaca buku tidak berubah), teks Library membuka /read/[id]. Yang sudah selesai (100%) tidak ikut: rak ini untuk "lanjut".
 */
export function buildReadingShelf(rows: ShelfSessionRow[] | null | undefined, limit = 6): ShelfBook[] {
  const sorted = [...(rows ?? [])].sort((a, b) => String(b.last_active_at ?? "").localeCompare(String(a.last_active_at ?? "")));
  const seen = new Set<string>();
  const out: ShelfBook[] = [];
  for (const s of sorted) {
    const key = s.text_id || s.source_key || "";
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const progress = typeof s.progress_pct === "number" ? Math.max(0, Math.min(100, s.progress_pct)) : null;
    if (progress !== null && progress >= 100) continue;
    const text = Array.isArray(s.texts) ? s.texts[0] : s.texts;
    const source = s.source_key ?? "";
    const book = source.startsWith("gutenberg_") ? source.slice("gutenberg_".length) : null;
    if (!book && !s.text_id) continue; // kunci sumber tak dikenal: tidak ada pembaca yang bisa dibuka
    // Placeholder tersimpan ("Unknown Title", "Unknown Author", ...) dianggap kosong: jangan tampil di rak
    const rawTitle = text?.title || s.source_title || null;
    const rawAuthor = text?.author || s.source_author || null;
    const needsMeta = !!book && isPlaceholderMeta(rawTitle);
    const title = isPlaceholderMeta(rawTitle) ? titleFromKey(book) : (rawTitle as string);
    const author = isPlaceholderMeta(rawAuthor) ? null : rawAuthor;
    out.push({
      id: key,
      href: shelfHref(book, s.text_id ?? null, title, author),
      title,
      author,
      coverUrl: book ? coverUrlForKey(book) : null,
      needsMeta,
      lastActive: s.last_active_at ?? null,
      progress,
    });
    if (out.length >= limit) break;
  }
  return out;
}

/** "5 menit lalu", "3 jam lalu", "2 hari lalu"; kosong bila tanggal tidak ada. */
export function agoLabel(iso: string | null | undefined, now: number = Date.now()): string {
  if (!iso) return "";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "";
  const min = Math.max(1, Math.round((now - t) / 60000));
  if (min < 60) return `${min} menit lalu`;
  const hour = Math.round(min / 60);
  if (hour < 24) return `${hour} jam lalu`;
  return `${Math.round(hour / 24)} hari lalu`;
}
