export const STARTER_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type StarterLevel = typeof STARTER_LEVELS[number];
export type StarterCategory = "grammar" | "koreksi" | "kosakata" | "bacaan" | "terjemahan" | "menulis";
export type KalaStarter = { id: string; text: string; category: StarterCategory; min: StarterLevel; max: StarterLevel; personal?: boolean };
// Bahasa Inggris yang keliru pada contoh koreksi lama adalah masukan pelajar.
export const KALA_STARTERS = ["Apa beda in, on, dan at?", "Koreksi kalimatku: I have went to school.", "Jelaskan idiom break the ice.", "Bantu aku memahami paragraf ini."];
const groups: [StarterCategory, [string, StarterLevel, StarterLevel][]][] = [
  ["grammar", [
    ["Kapan memakai am, is, dan are?", "A1", "A2"],
    ["Jelaskan beda a dan an dengan contoh sederhana.", "A1", "A2"],
    ["Apa beda I work dan I am working?", "A2", "B1"],
    ["Kapan memakai some dan any?", "A2", "B1"],
    ["Apa beda I lived here dan I have lived here?", "B1", "B2"],
    ["Bagaimana memakai kalimat pasif dalam laporan?", "B1", "B2"],
    ["Jelaskan inversi dalam Never have I seen such a view.", "C1", "C2"],
    ["Apa fungsi subjunctive dalam I suggest that he be present?", "C1", "C2"],
  ]],
  ["koreksi", [
    ["Periksa kalimat ini: She is my friend.", "A1", "A2"],
    ["Periksa kalimat ini: I go to school every day.", "A1", "A2"],
    [KALA_STARTERS[1], "A2", "B1"],
    ["Periksa kalimat ini: We visited the museum yesterday.", "A2", "B1"],
    ["Bantu koreksi paragraf Inggris yang akan kutempel.", "B1", "B2"],
    ["Periksa konsistensi tense dalam ceritaku.", "B1", "B2"],
    ["Tinjau ketepatan kolokasi dalam esai yang akan kutempel.", "C1", "C2"],
    ["Bantu menyunting paralelisme dan ambiguitas kalimatku.", "C1", "C2"],
  ]],
  ["kosakata", [
    ["Apa beda big dan small? Beri contoh kalimat.", "A1", "A2"],
    ["Bagaimana memakai kata happy dalam kalimat?", "A1", "A2"],
    [KALA_STARTERS[0], "A2", "B1"],
    [KALA_STARTERS[2], "A2", "B2"],
    ["Apa beda say, tell, speak, dan talk?", "B1", "B2"],
    ["Jelaskan pemakaian put off dengan contoh.", "B1", "B2"],
    ["Apa beda nuanced, subtle, dan ambiguous?", "C1", "C2"],
    ["Bagaimana register memengaruhi pilihan kata dalam esai?", "C1", "C2"],
  ]],
  ["bacaan", [
    ["Bantu aku membaca teks Inggris pendek tentang keluarga.", "A1", "A2"],
    ["Apa arti kalimat The cat is under the table?", "A1", "A2"],
    [KALA_STARTERS[3], "A2", "B1"],
    ["Bagaimana menemukan gagasan utama sebuah paragraf?", "A2", "B1"],
    ["Bantu aku mengenali sudut pandang dalam cerita ini.", "B1", "B2"],
    ["Bagaimana membedakan metafora dan perbandingan langsung?", "B1", "B2"],
    ["Bantu aku menafsirkan narator yang tidak dapat dipercaya.", "C1", "C2"],
    ["Bagaimana ironi dan simbol membentuk makna puisi ini?", "C1", "C2"],
  ]],
  ["terjemahan", [
    ["Bagaimana mengatakan selamat pagi dalam bahasa Inggris?", "A1", "A2"],
    ["Terjemahkan Aku suka membaca ke bahasa Inggris.", "A1", "A2"],
    ["Bagaimana mengatakan Bolehkah aku duduk di sini? dalam bahasa Inggris?", "A2", "B1"],
    ["Bantu menerjemahkan pesan singkat dengan nada sopan.", "A2", "B1"],
    ["Apa padanan bahasa Inggris untuk ungkapan ringan tangan?", "B1", "B2"],
    ["Bantu membandingkan dua terjemahan paragrafku.", "B1", "B2"],
    ["Bagaimana mempertahankan ambiguitas saat menerjemahkan puisi?", "C1", "C2"],
    ["Bantu memilih strategi terjemahan untuk ungkapan budaya ini.", "C1", "C2"],
  ]],
  ["menulis", [
    ["Bantu aku menulis tiga kalimat tentang diriku.", "A1", "A2"],
    ["Bantu aku menulis daftar kegiatan harian dalam bahasa Inggris.", "A1", "A2"],
    ["Bantu aku menulis pesan undangan singkat dalam bahasa Inggris.", "A2", "B1"],
    ["Beri kerangka paragraf tentang hobi membaca.", "A2", "B1"],
    ["Bantu menghubungkan ide antarparagraf dalam esai.", "B1", "B2"],
    ["Beri masukan untuk pembukaan cerita pendekku.", "B1", "B2"],
    ["Bantu menyeimbangkan argumen dan sanggahan dalam esai.", "C1", "C2"],
    ["Bagaimana membangun suara naratif yang konsisten?", "C1", "C2"],
  ]],
];
// Panduan kesulitan editorial, bukan sertifikasi CEFR.
export const KALA_STARTER_BANK: KalaStarter[] = groups.flatMap(([category, entries]) => entries.map(([text, min, max], i) => ({ id: `${category}-${i + 1}`, category, text, min, max })));
export function starterFits(s: KalaStarter, level?: string | null) {
  const i = STARTER_LEVELS.indexOf(level as StarterLevel);
  const low = i < 0 ? 1 : Math.max(0, i - 1), high = i < 0 ? 2 : Math.min(5, i + 1);
  return STARTER_LEVELS.indexOf(s.min) <= high && STARTER_LEVELS.indexOf(s.max) >= low;
}
export type StarterPersonal = { savedWord?: string | null; dueWord?: string | null; bookTitle?: string | null };
function clean(value?: string | null) { return typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f-\u009f<>]/g, "").trim().slice(0, 120) : ""; }
export function personalStarters(personal: StarterPersonal = {}): KalaStarter[] {
  const saved = clean(personal.savedWord), due = clean(personal.dueWord), book = clean(personal.bookTitle);
  const make = (id: string, category: StarterCategory, text: string): KalaStarter => ({ id, category, text, min: "A1", max: "C2", personal: true });
  return [
    ...(saved ? [make("personal-saved", "kosakata", `Apa arti ${saved} dan contoh pemakaiannya?`)] : []),
    ...(due ? [make("personal-due", "kosakata", `Buatkan 3 kalimat dengan ${due}.`)] : []),
    ...(book ? [make("personal-book", "bacaan", `Bantu aku memahami gaya bahasa di ${book}.`)] : []),
  ];
}
export function pickStarters({ level, personal = {}, excludeIds = [], rng = Math.random, count = 4, categories }: { level?: string | null; personal?: StarterPersonal; excludeIds?: string[]; rng?: () => number; count?: number; categories?: StarterCategory[] } = {}): KalaStarter[] {
  const shuffle = <T,>(values: T[]) => {
    const out = [...values];
    for (let i = out.length - 1; i > 0; i--) { const sample = rng(); const j = Math.floor((Number.isFinite(sample) ? Math.max(0, Math.min(0.999999, sample)) : 0) * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  };
  const allowed = (s: KalaStarter) => !categories || categories.includes(s.category);
  const pool = KALA_STARTER_BANK.filter(s => allowed(s) && starterFits(s, level));
  const result: KalaStarter[] = [], used = new Set<StarterCategory>();
  const add = (s: KalaStarter) => { if (result.length < Math.min(4, Math.max(0, count)) && !used.has(s.category)) { result.push(s); used.add(s.category); } };
  for (const s of shuffle(personalStarters(personal).filter(s => allowed(s) && !excludeIds.includes(s.id)))) add(s);
  for (const s of shuffle(pool.filter(s => !excludeIds.includes(s.id)))) add(s);
  for (const s of shuffle(pool)) add(s);
  return shuffle(result);
}
export const KALA_GREETINGS = [
  "Halo, aku Kala. Ada yang ingin kamu pahami hari ini?",
  "Hai! Mau membahas kata, bacaan, atau tulisanmu?",
  "Senang bertemu lagi. Kita mulai dari pertanyaan kecil, yuk.",
  "Selamat pagi! Mau belajar apa bersama Kala?",
  "Selamat siang! Ada kalimat yang ingin kita bahas?",
  "Selamat malam! Mari menutup hari dengan satu hal baru.",
];
export function pickGreeting(hour: number, rng = Math.random) {
  const timeIndex = hour >= 5 && hour < 11 ? 3 : hour >= 11 && hour < 18 ? 4 : 5;
  const options = [0, 1, 2, timeIndex];
  return KALA_GREETINGS[options[Math.min(3, Math.max(0, Math.floor(rng() * 4)))]];
}
