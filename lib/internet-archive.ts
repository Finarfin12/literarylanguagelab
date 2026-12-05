// Internet Archive (A6): pencarian dan pembacaan buku domain publik. Fungsi murni, diuji di tests/internet-archive.test.mts.
// Semua permintaan ke archive.org dilakukan server (app/api/ia/*) dengan rate limit, timeout, cache, dan User-Agent generik.
//
// Penyaring hak cipta (IA2) wajib: hanya mediatype texts berbahasa Inggris dengan (koleksi gutenberg ATAU
// possible-copyright-status NOT_IN_COPYRIGHT), dan TIDAK PERNAH item dari koleksi pinjaman/cetak-terbatas, karena
// buku modern pinjaman IA ternyata bisa diunduh teksnya.

export const IA_ID_PATTERN = /^[A-Za-z0-9._-]{1,100}$/;
export const IA_USER_AGENT = "LiteraryLanguageLab/1.0";
export const IA_ROWS = 20;
/** Koleksi yang tidak boleh ditampilkan atau dibaca. */
export const IA_EXCLUDED_COLLECTIONS = ["inlibrary", "printdisabled", "internetarchivebooks", "lendinglibrary"] as const;
export const IA_NOTICE_OCR = "Teks hasil pindaian, mungkin ada salah ketik.";

export function isValidIaId(id: unknown): id is string {
  return typeof id === "string" && IA_ID_PATTERN.test(id) && !id.includes("..");
}

const asList = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : typeof v === "string" ? [v] : []);

/** Buang karakter yang punya arti khusus di sintaks Lucene IA agar kata kunci dicari apa adanya. */
export function sanitizeIaTerms(q: string): string {
  return q
    .replace(/[+\-&|!(){}[\]^"~*?:\\/]/g, " ")
    .replace(/\b(AND|OR|NOT)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

/** Query advancedsearch lengkap dengan penyaring IA2; null bila kata kunci kosong setelah dibersihkan. */
export function buildIaQuery(q: string): string | null {
  const terms = sanitizeIaTerms(q);
  if (!terms) return null;
  const excluded = IA_EXCLUDED_COLLECTIONS.join(" OR ");
  return [
    `(title:(${terms}) OR creator:(${terms}))`,
    "mediatype:texts",
    "language:(eng OR English)",
    "(collection:gutenberg OR possible-copyright-status:NOT_IN_COPYRIGHT)",
    `NOT collection:(${excluded})`,
  ].join(" AND ");
}

export interface IaMetadataLike {
  metadata?: Record<string, unknown>;
}

/** Apakah item boleh dibaca (IA2/IA6), dari respons /metadata/<id>. */
export function isAllowedIaItem(meta: IaMetadataLike | null | undefined): boolean {
  const m = meta?.metadata;
  if (!m) return false;
  if (asList(m.mediatype)[0] !== "texts") return false;
  const collections = asList(m.collection).map((c) => c.toLowerCase());
  if (collections.some((c) => (IA_EXCLUDED_COLLECTIONS as readonly string[]).includes(c))) return false;
  const lang = asList(m.language).map((l) => l.toLowerCase());
  if (lang.length > 0 && !lang.some((l) => l === "eng" || l === "english" || l === "en")) return false;
  const status = asList(m["possible-copyright-status"])[0];
  return collections.includes("gutenberg") || status === "NOT_IN_COPYRIGHT";
}

export interface IaFile {
  name: string;
  format?: string;
  size?: string | number;
}

export interface IaTextFile {
  name: string;
  /** true = hasil OCR (_djvu.txt): perlu dibersihkan dan diberi pemberitahuan. */
  ocr: boolean;
}

const sizeOf = (f: IaFile) => Number(f.size) || 0;

/** Pilih berkas teks: .txt bersih (format Text) lebih dulu, baru _djvu.txt hasil OCR. null bila tidak ada. */
export function pickTextFile(files: readonly IaFile[] | null | undefined): IaTextFile | null {
  const list = (files ?? []).filter((f) => f && typeof f.name === "string" && !f.name.includes("/") && !f.name.startsWith("."));
  const clean = list
    .filter((f) => /\.txt$/i.test(f.name) && !/_djvu\.txt$/i.test(f.name) && !/_meta|_files|_hocr|_chocr|readme/i.test(f.name) && (f.format === undefined || f.format === "Text"))
    .sort((a, b) => sizeOf(b) - sizeOf(a));
  if (clean[0]) return { name: clean[0].name, ocr: false };
  const ocr = list.filter((f) => /_djvu\.txt$/i.test(f.name) || f.format === "DjVuTXT").sort((a, b) => sizeOf(b) - sizeOf(a));
  return ocr[0] ? { name: ocr[0].name, ocr: true } : null;
}

const ROMAN_OR_NUM = /^(?:[ivxlcdm]{1,8}|\d{1,4})$/i;
const STRUCTURE_WORD = /^(?:chapter|book|part|volume|vol|letter|act|scene|canto|section|stave)\b/i;

function isPageNoise(line: string): boolean {
  const t = line.trim();
  if (!t) return false;
  // Nomor halaman. Satu huruf kapital sendirian BUKAN nomor halaman: bisa huruf awal hias ("M" dari "MR. BENNET"), ditangani mergeDropCaps.
  if (t.length >= 2 && ROMAN_OR_NUM.test(t.replace(/[.\s]/g, "")) && t.length <= 8) return true;
  if (/^\d{1,4}$/.test(t)) return true;
  // "PREFACE. xvii" / "xvii PREFACE." / "12 THE TITLE": judul berjalan huruf kapital + nomor halaman
  if (/^[A-Z][A-Z .,'’-]{2,40}\s+(?:[ivxlcdm]{1,8}|\d{1,4})$/.test(t) && !STRUCTURE_WORD.test(t)) return true;
  if (/^(?:[ivxlcdm]{1,8}|\d{1,4})\s+[A-Z][A-Z .,'’-]{2,40}$/.test(t) && !STRUCTURE_WORD.test(t)) return true;
  return false;
}

/**
 * Huruf awal hias yang terpisah baris ("M" lalu "R. BENNET was among") digabung kembali ("MR. BENNET was among").
 * Syarat gabung: baris berisi satu huruf kapital dan paragraf berikutnya diawali kata kapital semua atau huruf kecil
 * (bukan judul bab). Satu huruf yang tidak bisa digabung (mis. penanda halaman "I") dibuang. Titik/koma yatim di awal
 * paragraf (huruf hias yang sudah hilang di pindaian, mis. ". BENNET") dibuang supaya tidak tampil sebagai kotoran;
 * hurufnya sendiri tidak bisa dipulihkan dari teks.
 */
export function mergeDropCaps(text: string): string {
  const paras = text.split(/\n{2,}/);
  const out: string[] = [];
  for (let i = 0; i < paras.length; i++) {
    const p = paras[i];
    if (/^[A-Z]$/.test(p.trim())) {
      const next = paras[i + 1] ?? "";
      const first = next.trim().split(/\s+/)[0] ?? "";
      const lead = /^[A-Z][A-Z.,'’-]*$/.test(first) || /^[a-z]/.test(first);
      if (next && lead && !STRUCTURE_WORD.test(next.trim())) paras[i + 1] = p.trim() + next.trimStart();
      continue;
    }
    // Huruf hias "MR" yang hilang dan menyisakan titik (". BENNET"): dipulihkan hanya bila teks sendiri memuat "Mr. Bennet"
    const lost = p.match(/^\s*\.\s+([A-Z]{2,})\b/);
    if (lost && new RegExp(`\\bMr\\. ${lost[1]}\\b`, "i").test(text)) {
      out.push(p.replace(/^\s*\.\s+/, "MR. "));
      continue;
    }
    out.push(p.replace(/^\s*[.,;:]\s+(?=[A-Z]{2,})/, ""));
  }
  return out.join("\n\n");
}

/**
 * Bersihkan teks OCR (IA5): gabung kata terpotong tanda hubung di akhir baris ("eigh-\nteenth" → "eighteenth"),
 * buang baris nomor halaman dan judul halaman berulang, rapatkan spasi ganda; paragraf (baris kosong) dipertahankan.
 */
export function cleanOcrText(input: string): string {
  const text = String(input ?? "").replace(/\r\n?/g, "\n").replace(/\f/g, "\n\n");
  const lines = text.split("\n");

  // Judul berjalan: baris pendek yang muncul >= 4 kali dianggap kepala halaman
  const counts = new Map<string, number>();
  for (const l of lines) {
    const t = l.trim();
    if (t && t.length <= 60) counts.set(t.toLowerCase(), (counts.get(t.toLowerCase()) ?? 0) + 1);
  }
  const running = new Set([...counts].filter(([k, n]) => n >= 4 && /[a-z]/i.test(k) && !STRUCTURE_WORD.test(k) && k.split(/\s+/).length <= 8).map(([k]) => k));

  const kept = lines.filter((l) => !isPageNoise(l) && !running.has(l.trim().toLowerCase()));
  let out = kept.join("\n");
  out = out.replace(/([A-Za-z])-[ \t]*\n[ \t]*([a-z])/g, "$1$2"); // kata terpotong tanda hubung
  out = out.replace(/[ \t]{2,}/g, " ").replace(/[ \t]+\n/g, "\n");
  out = out.replace(/\n{3,}/g, "\n\n");
  out = mergeDropCaps(out);
  out = joinOcrLines(out);
  out = tidyOcrPunctuation(out);
  return out.trim();
}

const HEADING_LINE = /^(?:chapter|book|part|volume|vol|letter|act|scene|canto|section|stave)\s+[0-9ivxlcdm]+\.?$/i;

/**
 * Baris hasil pindaian digabung menjadi prosa (O1): baris tunggal di dalam satu paragraf menjadi spasi, baris kosong tetap
 * pemisah paragraf. Tanpa ini baris pendek hasil OCR dibaca sebagai puisi oleh pemecah blok. Judul bab ("CHAPTER II.")
 * tetap paragraf sendiri. Hanya dipakai untuk teks OCR; teks bersih (.txt) tidak lewat sini sehingga puisinya utuh.
 */
export function joinOcrLines(text: string): string {
  return text
    .split(/\n{2,}/)
    .flatMap((para) => {
      const out: string[] = [];
      let buf: string[] = [];
      const flush = () => {
        if (buf.length) out.push(buf.join(" "));
        buf = [];
      };
      for (const raw of para.split("\n")) {
        const line = raw.trim();
        if (!line) continue;
        if (HEADING_LINE.test(line)) {
          flush();
          out.push(line);
        } else buf.push(line);
      }
      flush();
      return out;
    })
    .join("\n\n");
}

/** Rapikan spasi sebelum tanda baca ("go ;" → "go;") dan di dalam tanda kutip (`" I hope` → `"I hope`) (O2). */
export function tidyOcrPunctuation(text: string): string {
  return text
    .replace(/[ \t]+([;:,.!?])/g, "$1")
    .replace(/(^|[\s(\[])(["“])[ \t]+(?=[A-Za-z0-9'‘])/gm, "$1$2")
    .replace(/([\w.,;:!?])[ \t]+(["”])(?=[\s.,;:!?)\]]|$)/gm, "$1$2");
}

export interface IaDoc {
  identifier?: string;
  title?: string | string[];
  creator?: string | string[];
  subject?: string | string[];
  collection?: string | string[];
  downloads?: number | string;
}

export interface IaBookResult {
  id: string;
  title: string;
  author: string;
  subjects: string[];
  coverUrl: string;
  provider: "internetarchive";
}

/** Pemetaan hasil pencarian IA ke kartu buku. id diawali "ia:" agar pembaca membedakannya dari id Gutenberg. */
export function mapIaDoc(doc: IaDoc): IaBookResult | null {
  if (!isValidIaId(doc.identifier)) return null;
  const title = asList(doc.title)[0]?.trim();
  if (!title) return null;
  return {
    id: `ia:${doc.identifier}`,
    title,
    author: asList(doc.creator).join(", ") || "Unknown",
    subjects: asList(doc.subject).slice(0, 5),
    coverUrl: `https://archive.org/services/img/${doc.identifier}`,
    provider: "internetarchive",
  };
}

/** Urutan IA3: koleksi gutenberg lebih dulu, lalu unduhan terbanyak; urutan asal menjadi pemutus. */
export function rankIaDocs<T extends IaDoc>(docs: readonly T[]): T[] {
  const isGut = (d: IaDoc) => asList(d.collection).some((c) => c.toLowerCase() === "gutenberg");
  return docs
    .map((d, i) => ({ d, i }))
    .sort((a, b) => Number(isGut(b.d)) - Number(isGut(a.d)) || (Number(b.d.downloads) || 0) - (Number(a.d.downloads) || 0) || a.i - b.i)
    .map((x) => x.d);
}

/** URL unduhan dibentuk di server dari id dan nama berkas yang sudah divalidasi (klien tidak mengirim URL bebas untuk IA). */
export function iaDownloadUrl(id: string, fileName: string): string | null {
  if (!isValidIaId(id) || !fileName || fileName.includes("/") || fileName.includes("..") || fileName.startsWith(".")) return null;
  return `https://archive.org/download/${id}/${encodeURIComponent(fileName)}`;
}

/** Id item dari URL unduhan archive.org yang sah (https, host archive.org atau subdomain, path /download/<id>/<file>); selain itu null. */
export function parseIaDownloadUrl(value: string): { id: string; file: string } | null {
  try {
    const u = new URL(value);
    const host = u.hostname.toLowerCase();
    if (u.protocol !== "https:" || !(host === "archive.org" || host.endsWith(".archive.org"))) return null;
    const m = u.pathname.match(/^\/download\/([^/]+)\/([^/]+)$/);
    if (!m) return null;
    const id = decodeURIComponent(m[1]);
    const file = decodeURIComponent(m[2]);
    if (!isValidIaId(id) || file.includes("..") || file.startsWith(".")) return null;
    return { id, file };
  } catch {
    return null;
  }
}

/** Id pembaca "ia:<identifier>" (boleh berbentuk "ia%3A…" dari URL) → identifier; null bila bukan id IA. */
export function iaIdFromReaderId(readerId: string): string | null {
  let id = readerId;
  try {
    id = decodeURIComponent(readerId);
  } catch {
    // biarkan apa adanya
  }
  if (!id.startsWith("ia:")) return null;
  const ident = id.slice(3);
  return isValidIaId(ident) ? ident : null;
}

export const IA_ERROR_MESSAGE = "Internet Archive sedang bermasalah. Coba OpenLibrary atau Gutendex.";
export const IA_FORBIDDEN_MESSAGE = "Buku ini tidak bisa dibaca di sini karena status hak ciptanya atau karena termasuk koleksi pinjaman.";
