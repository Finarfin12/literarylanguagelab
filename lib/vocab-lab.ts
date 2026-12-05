// Vocab Lab (spek 12, T8): latihan kosakata tanpa AI, tanpa game, tanpa streak. Fungsi murni, tanpa React atau database,
// supaya bisa diuji unit (tests/vocab-lab.test.mts). Satu sesi = 10 butir, sekitar 5 menit.
//
// Alur: selectWords (V1) -> planSession (V2, V3, V4) -> klien menilai jawaban dengan gradeTyped/gradeMeaning ->
// buildSessionResult (V6) -> qualityFor menjadi kualitas SM-2 untuk kata tersimpan (V5, lewat lib/srs-review.ts).

export type LabFormat = "kartu" | "pilihan" | "pasangkan" | "ketik" | "isi" | "dikte" | "terjemah";
export type LabSource = "tersimpan" | "inti";
export type LabTier = "baru" | "menengah" | "kuat";

export const SESSION_SIZE = 10;

export const LAB_FORMATS: { key: LabFormat; label: string; hint: string }[] = [
  { key: "kartu", label: "Kartu", hint: "Lihat kata, ingat artinya, lalu balik kartu." },
  { key: "pilihan", label: "Pilihan ganda", hint: "Pilih arti yang tepat dari empat pilihan." },
  { key: "pasangkan", label: "Pasangkan", hint: "Cocokkan empat kata dengan artinya." },
  { key: "ketik", label: "Ketik kata", hint: "Baca artinya, ketik katanya dalam bahasa Inggris." },
  { key: "isi", label: "Isi kalimat", hint: "Lengkapi kalimat dengan kata yang hilang." },
  { key: "dikte", label: "Dikte", hint: "Dengarkan kata, ketik apa yang kamu dengar." },
  { key: "terjemah", label: "Terjemahkan", hint: "Baca kalimat pendek, tulis arti kata yang ditebalkan." },
];

/** Satu kata latihan. `vocabId` terisi bila kata tersimpan (ikut SRS); kata Kosakata Inti tidak punya `vocabId`. */
export interface LabWord {
  key: string;
  vocabId: string | null;
  word: string;
  meaning: string;
  /** Bahasa arti: "id" (Indonesia) atau "en" (definisi Inggris bila arti Indonesia belum ada). */
  lang: "id" | "en";
  example: string | null;
  pos: string | null;
  level: string | null;
  source: LabSource;
  mastery: number;
  repetition: number;
  interval: number;
  efactor: number;
  /** ISO; kata tersimpan yang jatuh tempo punya tanggal <= sekarang. */
  dueAt: string | null;
}

export interface PoolWord {
  word: string;
  meaning: string;
  lang: "id" | "en";
  pos: string | null;
  level: string | null;
}

const norm = (s: string) => s.trim().toLowerCase();

/** Huruf kecil, tanpa aksen, tanpa tanda baca, spasi tunggal. */
export function normalizeAnswer(s: string): string {
  return (s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’‘`´]/g, "'")
    .replace(/[^a-z0-9'\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// ---------- Pemilihan kata (V1) ----------

/** PRNG kecil bertaut seed supaya pemilihan bisa diuji deterministik (mulberry32). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const LEVEL_ORDER = ["A1", "A2", "B1", "B2", "C1", "C2"];

/** Level yang dipakai untuk Kosakata Inti: level profil (A0 dihitung A1), tanpa profil = A1. */
export function coreLevelFor(profileLevel: string | null | undefined): string {
  const l = (profileLevel ?? "").trim().toUpperCase();
  if (LEVEL_ORDER.includes(l)) return l;
  return "A1";
}

export interface SelectionInput {
  source: LabSource;
  /** Kata tersimpan pengguna (sudah punya arti); urutan bebas. */
  saved: LabWord[];
  /** Kandidat Kosakata Inti (tanpa vocabId). */
  core: LabWord[];
  profileLevel?: string | null;
  now?: Date;
  size?: number;
  seed?: number;
}

export interface Selection {
  words: LabWord[];
  /** Berapa kata yang diisi dari Kosakata Inti karena kata tersimpan kurang dari ukuran sesi (V1). */
  filledFromCore: number;
  source: LabSource;
}

function isDue(w: LabWord, now: Date): boolean {
  return !!w.dueAt && new Date(w.dueAt).getTime() <= now.getTime();
}

/**
 * V1. "tersimpan": jatuh tempo dulu (yang paling lama menunggu di depan), lalu yang lemah (penguasaan rendah, pengulangan sedikit).
 * Bila kurang dari `size`, sisanya dari Kosakata Inti level kamu dan jumlahnya dicatat di `filledFromCore`.
 * "inti": Kosakata Inti sesuai level, tanpa kata yang sudah kamu kuasai (penguasaan >= 3), diacak bertaut seed.
 */
export function selectWords(input: SelectionInput): Selection {
  const size = input.size ?? SESSION_SIZE;
  const now = input.now ?? new Date();
  const rand = seededRandom(input.seed ?? 1);
  const savedKeys = new Set(input.saved.map((w) => norm(w.word)));
  const masteredKeys = new Set(input.saved.filter((w) => w.mastery >= 3).map((w) => norm(w.word)));
  const level = coreLevelFor(input.profileLevel);

  const coreCandidates = input.core.filter((w) => !savedKeys.has(norm(w.word)) && !masteredKeys.has(norm(w.word)));
  const byLevel = coreCandidates.filter((w) => (w.level ?? "").toUpperCase() === level);
  // Bila level kamu kosong atau sedikit, ambil level terdekat ke atas lalu ke bawah agar sesi tetap penuh.
  const idx = LEVEL_ORDER.indexOf(level);
  const near = [...coreCandidates].sort((a, b) => {
    const da = Math.abs(LEVEL_ORDER.indexOf((a.level ?? "").toUpperCase()) - idx);
    const db = Math.abs(LEVEL_ORDER.indexOf((b.level ?? "").toUpperCase()) - idx);
    return da - db;
  });
  const corePicked = (n: number): LabWord[] => {
    const first = shuffle(byLevel, rand);
    const rest = shuffle(near.filter((w) => !byLevel.includes(w)), rand);
    return [...first, ...rest].slice(0, n);
  };

  if (input.source === "inti") {
    return { words: corePicked(size), filledFromCore: 0, source: "inti" };
  }

  const due = input.saved
    .filter((w) => isDue(w, now))
    .sort((a, b) => new Date(a.dueAt as string).getTime() - new Date(b.dueAt as string).getTime());
  const dueKeys = new Set(due.map((w) => w.key));
  const weak = input.saved
    .filter((w) => !dueKeys.has(w.key))
    .sort((a, b) => a.mastery - b.mastery || a.repetition - b.repetition || String(a.dueAt ?? "").localeCompare(String(b.dueAt ?? "")));
  const savedPicked = [...due, ...weak].slice(0, size);
  const fill = size - savedPicked.length;
  const filled = fill > 0 ? corePicked(fill) : [];
  return { words: [...savedPicked, ...filled], filledFromCore: filled.length, source: "tersimpan" };
}

// ---------- Pemilih format (V3) ----------

/** Tingkat penguasaan: baru/lemah, menengah, kuat. Kata Kosakata Inti belum pernah dilatih dihitung baru. */
export function tierOf(w: Pick<LabWord, "mastery" | "repetition">): LabTier {
  if (w.mastery >= 4) return "kuat";
  if (w.mastery >= 2) return "menengah";
  return "baru";
}

const TIER_FORMATS: Record<LabTier, LabFormat[]> = {
  baru: ["kartu", "pilihan"],
  menengah: ["pasangkan", "isi"],
  kuat: ["ketik", "dikte", "terjemah"],
};

export interface FormatContext {
  /** Peramban bisa membaca teks (speechSynthesis). Tanpa itu Dikte tidak dipilih. */
  canSpeak: boolean;
  /** Jumlah pengecoh yang tersedia untuk kata ini (pilihan ganda butuh 3). */
  distractors: number;
}

/** Kalimat dengan kata yang dikosongkan, atau null bila kata tidak ada di kalimat. Menerima bentuk -s, -es, -ed, -d, -ing. */
export function makeCloze(sentence: string | null | undefined, word: string): { text: string; answers: string[] } | null {
  const s = (sentence ?? "").trim();
  const w = word.trim();
  if (!s || !w || /\s/.test(w)) return null;
  const re = new RegExp(`\\b(${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})(s|es|ed|d|ing)?\\b`, "i");
  const m = s.match(re);
  if (!m || m.index === undefined) return null;
  const found = m[0];
  return { text: `${s.slice(0, m.index)}_____${s.slice(m.index + found.length)}`, answers: Array.from(new Set([w.toLowerCase(), found.toLowerCase()])) };
}

/** Kalimat contoh yang bisa dipakai untuk Terjemahkan: ada kata itu di dalamnya, dan pendek. */
export function usableExample(w: Pick<LabWord, "example" | "word">): string | null {
  const ex = (w.example ?? "").trim();
  if (!ex || ex.length > 160) return null;
  return makeCloze(ex, w.word) ? ex : null;
}

/** Format yang boleh dipakai untuk satu kata, urut dari yang paling cocok dengan tingkatnya. */
export function eligibleFormats(w: LabWord, ctx: FormatContext): LabFormat[] {
  const ok = (f: LabFormat): boolean => {
    switch (f) {
      case "kartu":
        return true;
      case "pilihan":
      case "pasangkan":
        return ctx.distractors >= 3;
      case "ketik":
        return true;
      case "isi":
        return !!makeCloze(w.example, w.word);
      case "dikte":
        return ctx.canSpeak;
      case "terjemah":
        return !!usableExample(w);
    }
  };
  return TIER_FORMATS[tierOf(w)].filter(ok);
}

/**
 * V3. Format per kata menurut tingkatnya; `index` memutar pilihan dalam tingkat yang sama supaya format bervariasi dalam satu sesi.
 * Bila tidak satu pun format tingkat itu memenuhi syarat, jatuh ke Kartu (selalu bisa).
 */
export function pickFormat(w: LabWord, index: number, ctx: FormatContext): LabFormat {
  const options = eligibleFormats(w, ctx);
  if (options.length === 0) return ctx.distractors >= 3 && tierOf(w) !== "kuat" ? "pilihan" : tierOf(w) === "kuat" ? "ketik" : "kartu";
  return options[index % options.length];
}

// ---------- Pengecoh (V4) ----------

/**
 * Pengecoh dari Kosakata Inti: bahasa arti sama, tanpa arti ganda dengan jawaban atau satu sama lain, tanpa kata yang sama.
 * Yang sekelas kata (pos) lalu selevel diutamakan. Hasil deterministik bertaut `seed`.
 */
export function pickDistractors(target: Pick<LabWord, "word" | "meaning" | "lang" | "pos" | "level">, pool: readonly PoolWord[], n = 3, seed = 1): PoolWord[] {
  const rand = seededRandom(seed);
  const targetMeaning = normalizeAnswer(target.meaning);
  const seen = new Set<string>([targetMeaning]);
  const candidates = shuffle(
    pool.filter((p) => norm(p.word) !== norm(target.word) && p.lang === target.lang && normalizeAnswer(p.meaning) !== targetMeaning),
    rand,
  );
  const score = (p: PoolWord) => (p.pos && p.pos === target.pos ? 2 : 0) + (p.level && p.level === target.level ? 1 : 0);
  candidates.sort((a, b) => score(b) - score(a));
  const out: PoolWord[] = [];
  for (const c of candidates) {
    const m = normalizeAnswer(c.meaning);
    if (seen.has(m)) continue;
    seen.add(m);
    out.push(c);
    if (out.length >= n) break;
  }
  return out;
}

// ---------- Rencana sesi (V2) ----------

export type PlanStep =
  | { kind: "single"; format: Exclude<LabFormat, "pasangkan">; word: LabWord; options?: string[] }
  | { kind: "pasangkan"; words: LabWord[]; meanings: string[] };

/**
 * Susun langkah sesi dari kata terpilih. Format per kata dari pickFormat; kata berformat Pasangkan dikumpulkan per empat
 * (sisa kurang dari tiga diubah jadi Pilihan ganda atau Kartu). Urutan akhir mengikuti urutan kata (kecuali Pasangkan yang
 * muncul di posisi kata pertamanya) agar kata jatuh tempo tetap didahulukan.
 */
export function planSession(words: LabWord[], pool: readonly PoolWord[], ctx: { canSpeak: boolean; seed?: number }): PlanStep[] {
  const seed = ctx.seed ?? 1;
  const info = words.map((w, i) => {
    const dist = pickDistractors(w, pool, 3, seed + i * 31);
    // Putaran format bergeser menurut seed supaya kata yang sama tidak selalu memakai format yang sama di tiap sesi.
    return { w, i, dist, format: pickFormat(w, i + (seed % 5), { canSpeak: ctx.canSpeak, distractors: dist.length }) };
  });
  const pairs = info.filter((x) => x.format === "pasangkan");
  // Pasangkan butuh sedikitnya 3 kata (idealnya 4); selebihnya turun ke Pilihan ganda atau Kartu.
  const groups: typeof pairs[] = [];
  for (let i = 0; i < pairs.length; i += 4) groups.push(pairs.slice(i, i + 4));
  const demoted = new Set<number>();
  for (const g of groups) {
    if (g.length < 3) for (const x of g) demoted.add(x.i);
  }
  const firstOfGroup = new Map<number, typeof pairs>();
  for (const g of groups) if (g.length >= 3) firstOfGroup.set(g[0].i, g);
  const grouped = new Set(groups.filter((g) => g.length >= 3).flat().map((x) => x.i));

  const steps: PlanStep[] = [];
  for (const x of info) {
    if (grouped.has(x.i)) {
      const g = firstOfGroup.get(x.i);
      if (g) {
        const meanings = shuffle(g.map((y) => y.w.meaning), seededRandom(seed + x.i));
        steps.push({ kind: "pasangkan", words: g.map((y) => y.w), meanings });
      }
      continue;
    }
    let format = x.format as Exclude<LabFormat, "pasangkan">;
    if (x.format === "pasangkan") format = x.dist.length >= 3 ? "pilihan" : "kartu";
    if (format === "pilihan") {
      const options = shuffle([x.w.meaning, ...x.dist.map((d) => d.meaning)], seededRandom(seed + x.i * 7));
      steps.push({ kind: "single", format, word: x.w, options });
    } else {
      steps.push({ kind: "single", format, word: x.w });
    }
  }
  return steps;
}

// ---------- Penilaian ----------

/** Selisih antar huruf (Levenshtein), batas kecil; dipakai hanya untuk petunjuk "hampir benar". */
export function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

export type Grade = "benar" | "hampir" | "salah";

/** Ketik/Isi/Dikte: benar bila sama setelah normalisasi huruf besar-kecil, aksen, dan tanda baca. Selisih satu huruf = "hampir" (dihitung salah). */
export function gradeTyped(answer: string, expected: string | string[]): Grade {
  const a = normalizeAnswer(answer);
  const targets = (Array.isArray(expected) ? expected : [expected]).map(normalizeAnswer).filter(Boolean);
  if (!a || targets.length === 0) return "salah";
  if (targets.includes(a)) return "benar";
  if (targets.some((t) => t.length >= 5 && editDistance(a, t) === 1)) return "hampir";
  return "salah";
}

/** Pisahkan arti menjadi alternatif ("berbicara / bercakap; mengobrol"). Tanpa AI. */
export function meaningAlternatives(meaning: string): string[] {
  return Array.from(
    new Set(
      meaning
        .split(/[\/;,]|\batau\b|\bor\b/gi)
        .map((p) => normalizeAnswer(p.replace(/\([^)]*\)/g, " ")))
        .filter((p) => p.length >= 2),
    ),
  );
}

/**
 * Terjemahkan (dinilai longgar, tanpa AI): jawaban benar bila setelah normalisasi huruf dan tanda baca sama dengan salah satu
 * alternatif arti, atau memuat alternatif itu sebagai kata utuh. Jawaban satu huruf atau terlalu pendek tidak dihitung.
 */
export function gradeMeaning(answer: string, meaning: string): Grade {
  const a = normalizeAnswer(answer);
  if (a.length < 2) return "salah";
  const alts = meaningAlternatives(meaning);
  if (alts.length === 0) return "salah";
  if (alts.includes(a)) return "benar";
  const padded = ` ${a} `;
  if (alts.some((alt) => padded.includes(` ${alt} `))) return "benar";
  if (alts.some((alt) => alt.length >= 5 && editDistance(a, alt) === 1)) return "hampir";
  return "salah";
}

// ---------- Hasil sesi (V5, V6) ----------

export interface AnswerRecord {
  key: string;
  vocabId: string | null;
  word: string;
  meaning: string;
  example: string | null;
  format: LabFormat;
  correct: boolean;
  source: LabSource;
}

/** Kualitas SM-2 (0-5) untuk satu jawaban: benar dengan mengetik/mengingat penuh = 5, pilihan atau kartu = 4, salah = 1. */
export function qualityFor(format: LabFormat, correct: boolean): number {
  if (!correct) return 1;
  switch (format) {
    case "ketik":
    case "isi":
    case "dikte":
      return 5;
    default:
      return 4;
  }
}

export interface SessionResult {
  total: number;
  correct: number;
  wrong: AnswerRecord[];
  /** Kata Kosakata Inti yang dilatih (yang salah di depan): bisa disimpan lewat "Simpan ke Kata" dan baru sesudahnya ikut SRS. */
  savable: AnswerRecord[];
  /** Pembaruan SRS yang harus dikirim: hanya kata tersimpan (punya vocabId). Kata inti tidak masuk SRS (V5). */
  srs: { vocabId: string; quality: number }[];
}

export function buildSessionResult(records: AnswerRecord[]): SessionResult {
  // Satu kata bisa dijawab dua kali (ulang yang salah): yang terakhir dipakai.
  const last = new Map<string, AnswerRecord>();
  for (const r of records) last.set(r.key, r);
  const finalRecords = [...last.values()];
  const wrong = finalRecords.filter((r) => !r.correct);
  return {
    total: finalRecords.length,
    correct: finalRecords.length - wrong.length,
    wrong,
    savable: [...finalRecords.filter((r) => !r.vocabId && !r.correct), ...finalRecords.filter((r) => !r.vocabId && r.correct)],
    srs: finalRecords.filter((r) => !!r.vocabId).map((r) => ({ vocabId: r.vocabId as string, quality: qualityFor(r.format, r.correct) })),
  };
}

/** Kalimat ringkas di akhir sesi; tanpa skor besar atau pujian berlebihan. */
export function summaryLine(r: Pick<SessionResult, "total" | "correct">): string {
  if (r.total === 0) return "Belum ada jawaban.";
  if (r.correct === r.total) return `Semua ${r.total} kata benar.`;
  return `${r.correct} dari ${r.total} kata benar.`;
}

// ---------- Bahasa arti ----------

const EN_WORDS = new Set(["the", "of", "to", "a", "an", "is", "are", "and", "or", "in", "that", "with", "for", "who", "which", "someone", "something", "not", "be", "you"]);
const ID_WORDS = new Set(["yang", "dan", "atau", "untuk", "dengan", "di", "ke", "dari", "itu", "ini", "tidak", "sesuatu", "seseorang", "adalah", "pada", "dalam", "oleh"]);

/** Tebak bahasa sebuah arti (kata tersimpan belum diberi tanda bahasa). "en" hanya bila jelas bahasa Inggris; selebihnya "id". */
export function guessMeaningLang(meaning: string): "id" | "en" {
  const tokens = normalizeAnswer(meaning).split(" ").filter(Boolean);
  let en = 0;
  let id = 0;
  for (const t of tokens) {
    if (EN_WORDS.has(t)) en++;
    if (ID_WORDS.has(t)) id++;
  }
  return en >= 1 && id === 0 && tokens.length >= 3 ? "en" : "id";
}
