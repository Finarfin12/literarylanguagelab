// Struktur Kata bertab (spek 12, T7): fungsi murni tanpa React/database, supaya bisa diuji unit (tests/kata-tabs.test.mts).
// Tab memakai URL (/kata, /kata/lab, /kata/grammar, /kata/teks): bisa dibagikan dan tombol kembali bekerja.

export type KataTabKey = "kata" | "lab" | "grammar" | "teks";

export interface KataTab {
  key: KataTabKey;
  label: string;
  href: string;
  /** Satu baris untuk pembaca layar dan tooltip. */
  description: string;
}

export const KATA_TABS: KataTab[] = [
  { key: "kata", label: "Kata", href: "/kata", description: "Review, kata tersimpan, Kosakata Inti, kamus, idiom, dan glosarium." },
  { key: "lab", label: "Vocab Lab", href: "/kata/lab", description: "Latihan 10 kata dengan tujuh format." },
  { key: "grammar", label: "Grammar", href: "/kata/grammar", description: "Grammar Dasar, Intermediate, dan Pro, serta Grammar Clinic." },
  { key: "teks", label: "Teks", href: "/kata/teks", description: "Library teks berjenjang, buat dan tambah teks, serta OCR Lens." },
];

/** Alat kata: daftar ringkas di bawah tab Kata. Semua rute sudah ada. */
export const KATA_TOOLS: { name: string; path: string; description: string }[] = [
  { name: "Literary Synonyms", path: "/tools/literary-synonyms", description: "Sinonim bernuansa sastra untuk sebuah kata." },
  { name: "Nuance Detector", path: "/tools/nuance-detector", description: "Bedakan nuansa kata-kata yang mirip artinya." },
  { name: "Lexicon Search", path: "/tools/lexicon-search", description: "Cari kata dan padanannya di seluruh koleksimu." },
  { name: "Slang Decoder", path: "/english-lab/slang-decoder", description: "Pahami bahasa gaul dan ungkapan informal." },
  { name: "Untranslatables", path: "/tools/untranslatables", description: "Kata yang sulit dipadankan dan cara menyiasatinya." },
  { name: "Time Traveler", path: "/tools/time-traveler", description: "Lihat bagaimana makna kata berubah dari masa ke masa." },
  { name: "Semantic Map", path: "/tools/semantic-map", description: "Peta makna berbentuk jaringan kata." },
];

/** Rute lama → tujuan barunya. Rute lama tetap hidup sebagai redirect; ini sumber tunggal untuk redirect dan uji. */
export const LEGACY_REDIRECTS: Record<string, string> = {
  "/library": "/kata/teks",
  "/gutenberg": "/baca",
  "/english-lab/grammar": "/kata/grammar",
  "/english-lab/flashcard": "/kata/lab",
};

/** Tab yang menyala untuk sebuah path (cocok per segmen). */
export function activeKataTab(pathname: string): KataTabKey | null {
  const p = pathname.split("?")[0].split("#")[0].replace(/\/+$/, "") || "/";
  if (p === "/kata/lab" || p.startsWith("/kata/lab/")) return "lab";
  if (p === "/kata/grammar" || p.startsWith("/kata/grammar/")) return "grammar";
  if (p === "/kata/teks" || p.startsWith("/kata/teks/")) return "teks";
  if (p === "/kata") return "kata";
  return null;
}

/** Bangun URL redirect dari rute lama dengan menyalin query-nya (mis. ?q= dan ?level= pada /library). */
export function legacyRedirectTarget(oldPath: string, search: Record<string, string | string[] | undefined> = {}): string | null {
  const target = LEGACY_REDIRECTS[oldPath];
  if (!target) return null;
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(search)) {
    if (v === undefined) continue;
    for (const item of Array.isArray(v) ? v : [v]) qs.append(k, item);
  }
  const s = qs.toString();
  return s ? `${target}?${s}` : target;
}

// ---- Grammar: tiga kelompok dari grammar_topics.cefr_level ----

export type GrammarGroupKey = "dasar" | "intermediate" | "pro";

export interface GrammarGroupDef {
  key: GrammarGroupKey;
  title: string;
  range: string;
  levels: string[];
}

export const GRAMMAR_GROUPS: GrammarGroupDef[] = [
  { key: "dasar", title: "Grammar Dasar", range: "A1 sampai A2", levels: ["A1", "A2"] },
  { key: "intermediate", title: "Grammar Intermediate", range: "B1 sampai B2", levels: ["B1", "B2"] },
  { key: "pro", title: "Grammar Pro", range: "C1 sampai C2", levels: ["C1", "C2"] },
];

/** Kelompok sebuah level; level tak dikenal (null, kosong, huruf kecil salah) jatuh ke null agar tidak hilang diam-diam. */
export function grammarGroupOf(level: string | null | undefined): GrammarGroupKey | null {
  const l = (level ?? "").trim().toUpperCase();
  for (const g of GRAMMAR_GROUPS) if (g.levels.includes(l)) return g.key;
  return null;
}

export interface GrammarGrouped<T> {
  group: GrammarGroupDef;
  topics: T[];
}

/**
 * Kelompokkan topik menurut level. Kelompok kosong (mis. tanpa topik B2) tidak ikut; topik dengan level tak dikenal
 * dimasukkan ke Grammar Dasar supaya tetap bisa dibuka. Urutan topik dipertahankan.
 */
export function groupGrammarTopics<T extends { cefr_level: string | null | undefined }>(topics: T[]): GrammarGrouped<T>[] {
  const buckets = new Map<GrammarGroupKey, T[]>(GRAMMAR_GROUPS.map((g) => [g.key, []]));
  for (const t of topics) buckets.get(grammarGroupOf(t.cefr_level) ?? "dasar")!.push(t);
  return GRAMMAR_GROUPS.map((group) => ({ group, topics: buckets.get(group.key)! })).filter((g) => g.topics.length > 0);
}
