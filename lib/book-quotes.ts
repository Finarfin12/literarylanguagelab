// Kutipan di buku ini (docs/v6/26 butir 2): mencari kalimat lain di buku yang sedang dibuka yang memuat
// kata/frasa terpilih. Murni dan tanpa AI, sehingga kutipan selalu asli dari teks buku.

export interface QuoteUnit { type: "heading" | "paragraph" | "verse"; text: string }
export interface QuotePage { start: number; end: number }
export interface QuoteChapter { index: number; title: string; page: number }

export interface BookQuote {
  /** Kalimat lengkap dari buku. */
  text: string;
  blockIndex: number;
  /** Posisi kalimat di dalam teks blok. */
  start: number;
  end: number;
  /** Posisi kata/frasa yang cocok di dalam `text`. */
  matchStart: number;
  matchEnd: number;
  /** Halaman 1-based, sama dengan "Hal" di pembaca. */
  page: number;
  chapter: string | null;
  key: string;
}

export interface FindQuotesOptions {
  /** Kalimat yang sedang dibaca: tidak dihitung. */
  exclude?: string | null;
  excludeBlockIndex?: number | null;
  /** Bentuk lain dari kata (mis. `forms` dari core_words). */
  forms?: string[];
  limit?: number;
  /** Kunci kutipan yang sudah ditampilkan (untuk "Muat lagi"). */
  skip?: Set<string>;
}

const ABBREVIATIONS = new Set(["mr", "mrs", "ms", "dr", "st", "sr", "jr", "prof", "mt", "vs", "etc", "no", "col", "gen", "capt", "lt", "sgt", "rev", "hon", "messrs", "mme", "m"]);

function normalizeText(text: string): string {
  return text.replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
}

/** Pecah teks menjadi kalimat beserta posisinya. Tidak memecah setelah singkatan umum (Mr., Dr., St.) atau inisial. */
export function splitSentences(text: string): { text: string; start: number; end: number }[] {
  const out: { text: string; start: number; end: number }[] = [];
  const re = /[.!?]+["'”’)\]]*(?=\s+|$)/g;
  let from = 0;
  let m: RegExpExecArray | null;
  const push = (s: number, e: number) => {
    const raw = text.slice(s, e);
    const lead = raw.length - raw.trimStart().length;
    const trimmed = raw.trim();
    if (trimmed) out.push({ text: trimmed, start: s + lead, end: s + lead + trimmed.length });
  };
  while ((m = re.exec(text))) {
    const end = m.index + m[0].length;
    const before = text.slice(from, m.index);
    const lastWord = /([A-Za-z]+)$/.exec(before)?.[1]?.toLowerCase() ?? "";
    const isAbbrev = m[0].startsWith(".") && m[0].length === 1 && (ABBREVIATIONS.has(lastWord) || /(^|\s)[A-Z]$/.test(before));
    if (isAbbrev) continue;
    push(from, end);
    from = end;
  }
  push(from, text.length);
  return out;
}

const VOWELS = "aeiou";

/** Bentuk turunan sederhana dari kata tunggal: -s, -es, -ed, -ing, -er, -est (termasuk y→i, buang e, ganda konsonan). */
export function wordForms(word: string): string[] {
  const w = word.toLowerCase();
  const set = new Set<string>([w]);
  const add = (s: string) => set.add(s);
  const endsE = w.endsWith("e");
  const endsY = /[^aeiou]y$/.test(w);
  const stem = endsE ? w.slice(0, -1) : endsY ? w.slice(0, -1) : w;
  add(w + "s");
  if (/(s|x|z|ch|sh|o)$/.test(w)) add(w + "es");
  if (endsY) {
    add(stem + "ies");
    add(stem + "ied");
    add(stem + "ier");
    add(stem + "iest");
    add(w + "ing");
  } else if (endsE) {
    add(w + "d");
    add(stem + "ing");
    add(w + "r");
    add(w + "st");
  } else {
    add(w + "ed");
    add(w + "ing");
    add(w + "er");
    add(w + "est");
    const last = w[w.length - 1];
    const prev = w[w.length - 2];
    if (w.length >= 3 && !VOWELS.includes(last) && !"wxy".includes(last) && VOWELS.includes(prev) && !VOWELS.includes(w[w.length - 3] ?? "")) {
      add(w + last + "ed");
      add(w + last + "ing");
      add(w + last + "er");
      add(w + last + "est");
    }
  }
  return [...set];
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function buildMatcher(term: string, forms: string[] = []): RegExp | null {
  const t = normalizeText(term).trim().replace(/\s+/g, " ").toLowerCase();
  if (!t || t.length > 120) return null;
  const isPhrase = t.includes(" ");
  const variants = isPhrase ? [t] : [...new Set([...wordForms(t), ...forms.map((f) => normalizeText(f).toLowerCase().trim()).filter(Boolean)])];
  const body = variants.map((v) => escapeRe(v).replace(/ /g, "\\s+")).join("|");
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${body})(?![\\p{L}\\p{N}])`, "giu");
}

function chapterOf(chapters: QuoteChapter[], blockIndex: number): string | null {
  let title: string | null = null;
  for (const c of chapters) {
    if (c.index <= blockIndex) title = c.title;
    else break;
  }
  return title;
}

function pageOf(pages: QuotePage[], blockIndex: number): number {
  const i = pages.findIndex((p) => blockIndex >= p.start && blockIndex < p.end);
  return (i === -1 ? Math.max(0, pages.length - 1) : i) + 1;
}

/** Pilih `limit` item tersebar merata dari awal sampai akhir (bukan N pertama berturut-turut). */
export function spreadPick<T>(items: T[], limit: number): T[] {
  if (items.length <= limit) return items.slice();
  if (limit <= 1) return [items[0]];
  const picked: T[] = [];
  const used = new Set<number>();
  for (let i = 0; i < limit; i++) {
    let idx = Math.round((i * (items.length - 1)) / (limit - 1));
    while (used.has(idx) && idx < items.length - 1) idx++;
    used.add(idx);
    picked.push(items[idx]);
  }
  return picked;
}

export function findQuotes(
  units: QuoteUnit[],
  pages: QuotePage[],
  chapters: QuoteChapter[],
  term: string,
  options: FindQuotesOptions = {},
): { total: number; items: BookQuote[] } {
  const matcher = buildMatcher(term, options.forms);
  if (!matcher) return { total: 0, items: [] };
  const limit = options.limit ?? 5;
  const exclude = options.exclude ? normalizeText(options.exclude).replace(/\s+/g, " ").trim() : null;
  const all: BookQuote[] = [];

  units.forEach((unit, blockIndex) => {
    if (unit.type === "heading" || !unit.text) return;
    const sentences = unit.type === "verse" ? splitVerse(unit.text) : splitSentences(unit.text);
    for (const s of sentences) {
      if (exclude) {
        const norm = normalizeText(s.text).replace(/\s+/g, " ").trim();
        const same = norm === exclude || norm.slice(0, 500) === exclude;
        if (same && (options.excludeBlockIndex == null || options.excludeBlockIndex === blockIndex)) continue;
      }
      matcher.lastIndex = 0;
      const m = matcher.exec(normalizeText(s.text));
      if (!m) continue;
      all.push({
        text: s.text,
        blockIndex,
        start: s.start,
        end: s.end,
        matchStart: m.index,
        matchEnd: m.index + m[0].length,
        page: pageOf(pages, blockIndex),
        chapter: chapterOf(chapters, blockIndex),
        key: `${blockIndex}:${s.start}`,
      });
    }
  });

  const remaining = options.skip ? all.filter((q) => !options.skip!.has(q.key)) : all;
  return { total: all.length, items: spreadPick(remaining, limit) };
}

function splitVerse(text: string) {
  const out: { text: string; start: number; end: number }[] = [];
  let pos = 0;
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (trimmed) {
      const start = pos + (line.length - line.trimStart().length);
      out.push({ text: trimmed, start, end: start + trimmed.length });
    }
    pos += line.length + 1;
  }
  return out;
}
