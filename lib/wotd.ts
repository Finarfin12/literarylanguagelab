// Logika murni Word of the Day (Fase 14f): kata deterministik per pengguna per hari + validasi respons AI. Tanpa import, diuji unit.

/** Hash string 32-bit (FNV-1a), stabil di semua lingkungan. */
export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export interface WotdCandidate {
  word: string;
  context?: string | null;
}

/** Kata hari ini: sama sepanjang hari untuk satu pengguna, berganti setiap hari. `dateKey` mis. "2026-11-01". */
export function pickWordOfTheDay<T extends WotdCandidate>(words: T[], userId: string, dateKey: string): T | null {
  const usable = words.filter((w) => w.word && w.word.trim()).sort((a, b) => a.word.localeCompare(b.word));
  if (usable.length === 0) return null;
  return usable[hashString(`${userId}:${dateKey}`) % usable.length];
}

/** Cadangan bila pengguna belum punya kosakata dan tabel core_words tidak tersedia. `meaning` = arti singkat bahasa Indonesia. */
export const FALLBACK_WORDS: (WotdCandidate & { meaning: string })[] = [
  { word: "serendipity", meaning: "kebetulan yang membawa keberuntungan" },
  { word: "mellifluous", meaning: "merdu dan enak didengar" },
  { word: "epiphany", meaning: "pencerahan yang datang tiba-tiba" },
  { word: "eloquence", meaning: "kefasihan berbicara atau menulis" },
  { word: "luminous", meaning: "bercahaya, terang" },
  { word: "ephemeral", meaning: "sebentar, cepat berlalu" },
  { word: "solitude", meaning: "keadaan menyendiri" },
];

/**
 * Kata ringkas untuk kartu: satu sumber untuk kartu dan panel (GET /api/wotd?ringkas=1). `source`: "baru" = kata baru dari
 * Kosakata Inti sesuai level, "lemah" = kata tersimpan yang paling lemah, "cadangan" = daftar cadangan.
 */
export interface WotdBrief {
  word: string;
  meaning: string;
  level: string | null;
  source: "baru" | "lemah" | "cadangan";
  context: string | null;
}

export interface WotdSavedWord {
  word: string;
  mastery?: number | null;
  meaning?: string | null;
  context?: string | null;
}

export interface WotdCoreWord {
  word: string;
  cefr_estimate?: string | null;
  translation_id?: string | null;
  definition_en?: string | null;
  example?: string | null;
}

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

/** Level yang dipakai untuk memilih kata baru: level profil (A0 dihitung A1); tanpa profil A1. */
export function wotdLevel(level: string | null | undefined): string {
  const l = (level ?? "").trim().toUpperCase();
  return LEVELS.includes(l) ? l : "A1";
}

const wkey = (w: string) => w.trim().toLowerCase();

/**
 * Urutan pemilihan (keputusan koordinator), deterministik per pengguna per hari:
 * 1. kata BARU dari core_words sesuai level yang belum ada di vocabulary pengguna (arti: translation_id, selain itu definisi Inggris);
 * 2. bila tidak ada, kata tersimpan yang paling lemah;
 * 3. bila tidak ada, FALLBACK_WORDS.
 */
export function selectWordOfTheDay(input: { userId: string; dateKey: string; level?: string | null; saved: WotdSavedWord[]; core: WotdCoreWord[] }): WotdBrief {
  const seed = `${input.userId}:${input.dateKey}`;
  const level = wotdLevel(input.level);
  const owned = new Set(input.saved.map((s) => wkey(s.word)));
  const usable = input.core.filter((c) => c.word && c.word.trim() && (c.translation_id?.trim() || c.definition_en?.trim()) && !owned.has(wkey(c.word)));
  const atLevel = usable.filter((c) => (c.cefr_estimate ?? "").toUpperCase() === level);
  // Level kamu habis atau kosong: level terdekat supaya kartu tetap menawarkan kata baru
  const idx = LEVELS.indexOf(level);
  const pool = atLevel.length > 0 ? atLevel : [...usable].sort((a, b) => Math.abs(LEVELS.indexOf((a.cefr_estimate ?? "").toUpperCase()) - idx) - Math.abs(LEVELS.indexOf((b.cefr_estimate ?? "").toUpperCase()) - idx));
  if (pool.length > 0) {
    const nearest = atLevel.length > 0 ? pool : pool.filter((c) => c.cefr_estimate === pool[0].cefr_estimate);
    const sorted = [...nearest].sort((a, b) => a.word.localeCompare(b.word));
    const c = sorted[hashString(seed) % sorted.length];
    return { word: c.word.trim(), meaning: (c.translation_id?.trim() || c.definition_en?.trim()) as string, level: c.cefr_estimate ?? null, source: "baru", context: c.example ?? null };
  }
  const saved = input.saved.filter((s) => s.word && s.word.trim());
  if (saved.length > 0) {
    const min = Math.min(...saved.map((s) => s.mastery ?? 0));
    const weakest = saved.filter((s) => (s.mastery ?? 0) === min).sort((a, b) => a.word.localeCompare(b.word));
    const s = weakest[hashString(seed) % weakest.length];
    return { word: s.word.trim(), meaning: s.meaning?.trim() || "kata yang kamu simpan", level: null, source: "lemah", context: s.context ?? null };
  }
  return fallbackBrief(input.userId, input.dateKey);
}

/** Cadangan konsisten (kartu dan panel memakai kata yang sama) saat API gagal atau semua sumber kosong. */
export function fallbackBrief(userId: string, dateKey: string): WotdBrief {
  const f = FALLBACK_WORDS[hashString(`${userId}:${dateKey}`) % FALLBACK_WORDS.length];
  return { word: f.word, meaning: f.meaning, level: null, source: "cadangan", context: null };
}

/** Kata dari parameter ?word= harus berupa satu kata biasa agar aman masuk ke prompt. */
export function cleanWordParam(raw: string | null | undefined): string | null {
  const w = (raw ?? "").trim();
  return /^[A-Za-z][A-Za-z'-]{1,39}$/.test(w) ? w : null;
}

export interface WotdLesson {
  word: string;
  lesson: string;
  collocations: string[];
  quiz: { question: string; options: string[]; answer: number };
}

/** Bentuk respons yang aman dikirim ke UI; null bila kuis tidak valid (opsi 2–4, jawaban dalam rentang). */
export function validateWotd(raw: unknown, expectedWord: string): WotdLesson | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const quiz = o.quiz as Record<string, unknown> | undefined;
  if (!quiz || typeof quiz.question !== "string" || !quiz.question.trim()) return null;
  const options = Array.isArray(quiz.options) ? quiz.options.filter((x): x is string => typeof x === "string" && x.trim() !== "").map((x) => x.trim()) : [];
  if (options.length < 2 || options.length > 4) return null;
  const answer = typeof quiz.answer === "number" ? quiz.answer : Number(quiz.answer);
  if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) return null;
  const lesson = typeof o.lesson === "string" ? o.lesson.trim() : "";
  if (!lesson) return null;
  const collocations = Array.isArray(o.collocations) ? o.collocations.filter((x): x is string => typeof x === "string" && x.trim() !== "").map((x) => x.trim()).slice(0, 3) : [];
  return { word: expectedWord, lesson, collocations, quiz: { question: quiz.question.trim(), options, answer } };
}
