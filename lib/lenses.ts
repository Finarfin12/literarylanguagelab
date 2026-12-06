// Definisi lensa kata di sidebar baca (docs/v6/26): 4 kelompok, 11 lensa, label Indonesia.
// Dipakai klien (tombol) dan server (alias id lama). Tanpa import agar mudah diuji unit.

export type LensSource = "ai" | "data" | "book";
export type LensGroupId = "makna" | "bunyi" | "asal" | "struktur";

export interface LensDef {
  id: string;
  label: string;
  group: LensGroupId;
  source: LensSource;
}

export const LENS_GROUPS: { id: LensGroupId; label: string }[] = [
  { id: "makna", label: "Makna" },
  { id: "bunyi", label: "Bunyi" },
  { id: "asal", label: "Asal & budaya" },
  { id: "struktur", label: "Struktur" },
];

export const LENSES: LensDef[] = [
  { id: "literary-focus", label: "Fokus sastra", group: "makna", source: "ai" },
  { id: "translate", label: "Terjemahan", group: "makna", source: "ai" },
  { id: "nuance", label: "Nuansa & sinonim", group: "makna", source: "ai" },
  { id: "phonetics", label: "Pelafalan", group: "bunyi", source: "data" },
  { id: "rhyme", label: "Rima", group: "bunyi", source: "data" },
  { id: "etymology", label: "Asal kata", group: "asal", source: "ai" },
  { id: "cultural", label: "Budaya", group: "asal", source: "ai" },
  { id: "book-quotes", label: "Kutipan di buku ini", group: "asal", source: "book" },
  { id: "grammar", label: "Grammar", group: "struktur", source: "ai" },
  { id: "collocations", label: "Kolokasi", group: "struktur", source: "data" },
  { id: "semantic-map", label: "Peta makna", group: "struktur", source: "data" },
];

/** Id lama → id baru. API tetap menerima id lama supaya klien lama tidak rusak. */
export const LENS_ALIASES: Record<string, string> = {
  dictionary: "literary-focus",
  synonyms: "nuance",
  "time-traveler": "etymology",
  // Quote lama mengarang kutipan dari ingatan model; kini ditangani lokal (book-quotes), bukan AI.
  quote: "literary-focus",
  lyricism: "sentence-sound",
  metaphors: "sentence-idioms",
};

export function resolveLensId(id: string): string {
  return LENS_ALIASES[id] ?? id;
}

// Kata tugas: lensa budaya/asal kata jarang bermakna, dan Grammar lebih berguna sebagai lensa awal.
const FUNCTION_WORDS = new Set(
  (
    "a an the and or but nor so yet of in on at by for with without to from into onto upon over under about as than " +
    "is am are was were be been being do does did have has had will would shall should can could may might must " +
    "i me my mine you your yours he him his she her hers it its we us our ours they them their theirs this that these those " +
    "not no if then there here who whom whose which what when where why how"
  ).split(" "),
);

export function normalizeTerm(term: string): string {
  return term.trim().replace(/\s+/g, " ");
}

export function wordCount(term: string): number {
  const t = normalizeTerm(term);
  return t ? t.split(" ").length : 0;
}

export function isFunctionWord(term: string): boolean {
  const t = normalizeTerm(term).toLowerCase();
  return wordCount(t) === 1 && FUNCTION_WORDS.has(t);
}

/** Lensa awal: kata tugas membuka Grammar, selain itu Fokus sastra. */
export function initialLens(term: string): string {
  return isFunctionWord(term) ? "grammar" : "literary-focus";
}

/** Lensa yang kurang cocok untuk istilah ini diredupkan dengan keterangan singkat (tetap bisa diketuk). */
export function lensRelevance(lensId: string, term: string): { dim: boolean; note?: string } {
  const words = wordCount(term);
  if ((lensId === "rhyme" || lensId === "phonetics") && words > 3) {
    return { dim: true, note: "Dirancang untuk satu kata; frasa panjang kurang cocok." };
  }
  if ((lensId === "cultural" || lensId === "etymology") && isFunctionWord(term)) {
    return { dim: true, note: "Kata tugas jarang punya rujukan budaya atau asal kata yang menarik." };
  }
  return { dim: false };
}

export type SourceLabelKind = "ai" | "datamuse" | "book";

export function sourceLabel(kind: SourceLabelKind): string {
  if (kind === "datamuse") return "Sumber: data Datamuse";
  if (kind === "book") return "Sumber: dari buku ini";
  return "Berbantuan AI. Cek kembali bila penting.";
}
