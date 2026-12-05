// Deteksi kata dari titik ketuk (docs/v6/19, T1/T4/T7): tanpa membungkus tiap kata dengan <span>.
// Fungsi murni: menerima teks node + offset karakter dari caretPositionFromPoint/caretRangeFromPoint.
// Pemeriksaan "apakah titik benar-benar di atas kata" (bukan di spasi) dilakukan di lapisan DOM (lib/reader/dom-word.ts).

export interface WordHit {
  word: string;
  start: number;
  end: number;
}

// Kata = huruf/angka (Unicode) dengan apostrof atau tanda hubung DI DALAMNYA: "don't", "well-known".
// Garis bawah (_the_), titik, koma, dan tanda baca di tepi tidak ikut.
const TOKEN = /[\p{L}\p{M}\p{N}]+(?:['’\-][\p{L}\p{M}\p{N}]+)*/gu;
export const MAX_WORD_LENGTH = 40;

/** Kata yang memuat offset (caret di dalam kata atau tepat di tepinya). Offset di antara dua spasi → null. */
export function wordAtOffset(text: string, offset: number): WordHit | null {
  if (!text || !Number.isInteger(offset) || offset < 0 || offset > text.length) return null;
  TOKEN.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = TOKEN.exec(text))) {
    const start = m.index;
    const end = start + m[0].length;
    if (offset < start) return null;
    if (offset <= end) return m[0].length > MAX_WORD_LENGTH ? null : { word: m[0], start, end };
  }
  return null;
}

/** Bersihkan tanda baca di tepi hasil seleksi (T4): "_the_" → "the", "mind." → "mind", kontraksi dipertahankan. */
export function cleanPhrase(raw: string): string {
  return raw
    .replace(/^[^\p{L}\p{N}]+/u, "")
    .replace(/[^\p{L}\p{N}]+$/u, "")
    .replace(/\s+/g, " ")
    .trim();
}

export const MAX_PHRASE_WORDS = 5;

/** Seleksi yang boleh dicari: satu kata atau frasa pendek (≤ 5 kata), satu baris. Selain itu null. */
export function phraseFromSelection(raw: string): string | null {
  if (!raw || /[\n\r]/.test(raw.trim())) return null;
  const cleaned = cleanPhrase(raw);
  if (!cleaned) return null;
  const words = cleaned.split(" ");
  if (words.length > MAX_PHRASE_WORDS || cleaned.length > 120) return null;
  return cleaned;
}
