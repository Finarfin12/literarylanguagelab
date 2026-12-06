// Kunci cache jawaban AI lensa (docs/v6/26 butir 8): (kata dinormalkan, hash kalimat konteks, lensa, bahasa penjelasan, versi prompt).
// Emoji (pictionary) di-cache per kata saja. Tanpa data pengguna: kunci hanya berisi hash.
import { createHash } from "node:crypto";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export function normalizeCacheWord(word: string): string {
  return word.normalize("NFKC").toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
}

export function lensCacheKey(input: { word: string; context: string | null | undefined; lens: string; languageKey: string; promptVersion: string }): string {
  const word = normalizeCacheWord(input.word);
  if (input.lens === "pictionary") return sha(`${input.promptVersion}|pictionary|${word}`);
  const ctx = sha(normalizeCacheWord(input.context ?? "")).slice(0, 24);
  return sha(`${input.promptVersion}|${input.lens}|${input.languageKey}|${word}|${ctx}`);
}

/** Jawaban layak di-cache: tidak kosong dan bukan pesan galat. */
export function isCacheable(result: string | null | undefined): boolean {
  return typeof result === "string" && result.trim().length > 0 && !/^Terjadi kesalahan/i.test(result.trim());
}
