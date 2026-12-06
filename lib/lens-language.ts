// Satu-satunya sumber aturan bahasa jawaban lensa (docs/v6/26 butir 3).
// Prompt lensa tidak boleh menyebut bahasa sendiri; bahasa ditentukan di sini.
// Urutan: Terjemahan selalu Indonesia → preferensi eksplisit pengguna (id/en) → level CEFR → Indonesia sederhana.

import { explanationInstruction } from "./cefr";

export type LanguagePref = "id" | "en" | "auto" | null | undefined;

/** Mode yang jawabannya selalu berbahasa Indonesia karena memang terjemahan. */
const ALWAYS_INDONESIAN = new Set(["translate", "sentence-translation"]);

export function lensLanguageKey(level: string | null | undefined, pref: LanguagePref, lens: string): string {
  if (ALWAYS_INDONESIAN.has(lens)) return "id-fixed";
  if (pref === "id" || pref === "en") return `pref-${pref}`;
  return level ? `level-${level}` : "default-id";
}

export function lensLanguageRule(level: string | null | undefined, pref: LanguagePref, lens: string): string {
  if (ALWAYS_INDONESIAN.has(lens)) {
    return "Write the translation and your short explanation in Indonesian. Keep the original English word or phrase quoted in English.";
  }
  if (pref === "id") {
    return "Write the explanation in simple Indonesian. Keep English words and example sentences in English.";
  }
  if (pref === "en") {
    return "Write the explanation in clear English.";
  }
  const byLevel = explanationInstruction(level);
  if (byLevel) return byLevel;
  return "Write the explanation in simple Indonesian. Keep English words and example sentences in English.";
}

/** Nilai def_language dari pengaturan: hanya "id"/"en" yang eksplisit; selain itu ikut level. */
export function normalizeLanguagePref(value: unknown): LanguagePref {
  return value === "id" || value === "en" ? value : "auto";
}
