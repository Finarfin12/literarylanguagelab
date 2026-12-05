// Markup konten pelajaran (K19-K21): istilah yang bisa disentuh, diagram bertahap, kotak "Kenapa ini penting", dan waktu baca.
// Fungsi murni, tanpa React, diuji di tests/lesson-markup.test.mts. Markup yang rusak dibiarkan sebagai teks biasa
// (tidak pernah membuat pelajaran gagal tampil), dan konten tanpa markup tampil persis seperti sebelumnya.
//
// Penulisan dalam body_md pelajaran:
//   {{istilah|penjelasan singkat}}        → kata yang bisa disentuh untuk melihat penjelasan
//   ```langkah ... --- ... ```            → diagram bertahap; langkah dipisah baris "---", tiap langkah berupa Markdown
//   ## Kenapa ini penting                 → kotak di bagian atas (sampai judul "##" berikutnya)

export const WORDS_PER_MINUTE = 200;

export type LessonBlock = { type: "md"; text: string } | { type: "steps"; steps: string[] };

export interface ParsedLesson {
  /** Isi bagian "Kenapa ini penting"; null bila tidak ada (kotak disembunyikan, bukan dikarang). */
  why: string | null;
  /** Isi pelajaran tanpa bagian "Kenapa ini penting", dipecah menjadi teks dan diagram bertahap. */
  blocks: LessonBlock[];
  /** Jumlah kata yang dibaca (istilah dihitung sebagai katanya, penjelasan popover tidak). */
  words: number;
  /** Perkiraan menit baca: 200 kata per menit, minimal 1. */
  minutes: number;
}

const FENCE = /^\s{0,3}```/;
const WHY_HEADING = /^##\s+kenapa ini penting\s*\??\s*$/i;
const ANY_H1_H2 = /^#{1,2}\s+\S/;
const TERM = /\{\{([^{}|\n[\]]{1,60})\|([^{}\n]{1,300})\}\}/g;

/** Kata yang dihitung sebagai bacaan: tanda markup dibuang, {{istilah|penjelasan}} hanya istilahnya. */
export function countWords(md: string): number {
  const plain = md
    .replace(TERM, "$1")
    .replace(/```[a-z]*/g, " ")
    .replace(/^\s*---\s*$/gm, " ")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_`>|]/g, " ");
  const tokens = plain.split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t));
  return tokens.length;
}

/** Perkiraan menit baca dari jumlah kata. */
export function readingMinutes(words: number): number {
  return Math.max(1, Math.round((Number.isFinite(words) ? words : 0) / WORDS_PER_MINUTE));
}

/**
 * Pecah pelajaran: ambil bagian "Kenapa ini penting" (di luar blok kode), lalu pisahkan blok ```langkah.
 * Blok ```langkah yang tidak ditutup tetap menjadi teks biasa.
 */
export function parseLessonMarkup(md: string | null | undefined): ParsedLesson {
  const lines = String(md ?? "").replace(/\r\n/g, "\n").split("\n");

  // 1. Bagian "Kenapa ini penting": dari judulnya sampai judul # atau ## berikutnya (di luar blok kode)
  const rest: string[] = [];
  const whyLines: string[] = [];
  let inFence = false;
  let inWhy = false;
  let whyFound = false;
  for (const line of lines) {
    if (FENCE.test(line)) inFence = !inFence;
    if (!inFence && !FENCE.test(line)) {
      if (WHY_HEADING.test(line) && !whyFound) {
        inWhy = true;
        whyFound = true;
        continue;
      }
      if (inWhy && ANY_H1_H2.test(line)) inWhy = false;
    }
    (inWhy ? whyLines : rest).push(line);
  }
  const whyText = whyLines.join("\n").trim();

  // 2. Blok diagram bertahap
  const blocks: LessonBlock[] = [];
  let buffer: string[] = [];
  const flush = () => {
    const text = buffer.join("\n").trim();
    if (text) blocks.push({ type: "md", text });
    buffer = [];
  };
  for (let i = 0; i < rest.length; i++) {
    if (/^\s{0,3}```langkah\s*$/.test(rest[i])) {
      let close = -1;
      for (let j = i + 1; j < rest.length; j++) {
        if (/^\s{0,3}```\s*$/.test(rest[j])) {
          close = j;
          break;
        }
      }
      if (close > i) {
        const steps = rest
          .slice(i + 1, close)
          .join("\n")
          .split(/^\s*---\s*$/m)
          .map((s) => s.trim())
          .filter(Boolean);
        if (steps.length > 0) {
          flush();
          blocks.push({ type: "steps", steps });
          i = close;
          continue;
        }
      }
    }
    buffer.push(rest[i]);
  }
  flush();

  const words = countWords([whyText, ...blocks.map((b) => (b.type === "md" ? b.text : b.steps.join("\n"))) ].join("\n"));
  return { why: whyText || null, blocks, words, minutes: readingMinutes(words) };
}

/** Ubah {{istilah|penjelasan}} menjadi tautan Markdown khusus [istilah](<term:...>) yang dikenali penampil pelajaran. */
export function termMarkdown(md: string): string {
  return md.replace(TERM, (_m, term: string, explanation: string) => `[${term.trim()}](<term:${encodeURIComponent(explanation.trim())}>)`);
}

/** Penjelasan dari tautan term:... ; null bila bukan tautan istilah atau rusak. */
export function termFromHref(href: string | undefined | null): string | null {
  if (!href || !href.startsWith("term:")) return null;
  try {
    const text = decodeURIComponent(href.slice("term:".length)).trim();
    return text || null;
  } catch {
    return null;
  }
}

/** Teks polos pelajaran (untuk tombol Salin): tanpa penanda istilah dan blok langkah dipisah garis. */
export function lessonPlainText(title: string, md: string | null | undefined): string {
  const parsed = parseLessonMarkup(md);
  const parts: string[] = [title];
  if (parsed.why) parts.push("Kenapa ini penting?\n" + parsed.why.replace(TERM, "$1 ($2)"));
  for (const b of parsed.blocks) {
    parts.push(b.type === "md" ? b.text.replace(TERM, "$1 ($2)") : b.steps.map((s, i) => `Langkah ${i + 1}: ${s}`).join("\n"));
  }
  return parts.join("\n\n");
}
