// Tutorial awal (K26-K28): lima langkah sorotan bersama Kala. Fungsi murni, diuji di tests/tour.test.mts.
// Status tur disimpan per akun di profiles.preferences.tour_v6 ('done' | 'skipped'), bukan per browser (K27).

export const TOUR_PREF_KEY = "tour_v6";
export type TourStatus = "done" | "skipped";

/** Tur otomatis hanya muncul untuk pengguna yang baru selesai onboarding (hari). Mengulang dari Bantuan tidak dibatasi. */
export const TOUR_RECENT_DAYS = 14;

/** Halaman tempat tur dimulai: Peta Belajar memuat dua sorotan pertama. */
export const TOUR_START_PATHS = ["/belajar"];

/** Parameter URL untuk mengulang tur dari Bantuan: /belajar?tur=1. */
export const TOUR_REPLAY_PARAM = "tur";

/** Alat di pembaca (panel Alat) dikerjakan di PR B (K7); sampai ada, langkah 3 tidak menjanjikannya. */
export const READER_TOOLS_READY = false;

export interface TourTarget {
  /** Nilai atribut data-tour pada elemen yang disorot. */
  name: string;
  /** Teks khusus untuk target ini; bila kosong dipakai teks langkah. */
  text?: string;
}

export interface TourStep {
  id: string;
  /** Target berurutan: yang pertama terlihat di layar dipakai (HP dan desktop punya elemen berbeda). */
  targets: TourTarget[];
  text: string;
}

export const TOUR_STEPS: TourStep[] = [
  { id: "peta", targets: [{ name: "peta" }], text: "Ini Peta Belajarmu. Tanda ● adalah posisimu sekarang." },
  { id: "lanjutkan", targets: [{ name: "lanjutkan" }], text: "Tombol Lanjutkan selalu membawamu ke langkah berikutnya." },
  {
    id: "baca",
    targets: [{ name: "nav-baca" }],
    text: READER_TOOLS_READY
      ? "Di Baca, pilih kalimat mana pun lalu ketuk Alat untuk arti, nada, atau idiom."
      : "Di Baca, ketuk kata mana pun untuk melihat arti dan contohnya.",
  },
  { id: "kata", targets: [{ name: "nav-kata" }], text: "Kata yang kamu simpan berkumpul di Kata dan diulang otomatis." },
  {
    id: "tanya",
    targets: [
      { name: "tanya-kala", text: "Bingung? Ketuk Tanya Kala di sini kapan saja untuk bertanya soal bahasa." },
      { name: "nav-menu", text: "Bingung? Tanya Kala ada di Menu. Ketuk Menu kapan saja untuk bertanya soal bahasa." },
    ],
    text: "Bingung? Ketuk Tanya Kala kapan saja untuk bertanya soal bahasa.",
  },
];

/** Status tur dari profiles.preferences; null bila belum selesai atau dilewati. */
export function tourStatus(preferences: unknown): TourStatus | null {
  if (typeof preferences !== "object" || preferences === null) return null;
  const v = (preferences as Record<string, unknown>)[TOUR_PREF_KEY];
  return v === "done" || v === "skipped" ? v : null;
}

/** Preferences baru dengan status tur; kunci lain (reading, dictionary, dll.) dipertahankan apa adanya. */
export function mergeTourStatus(preferences: unknown, status: TourStatus): Record<string, unknown> {
  const base = typeof preferences === "object" && preferences !== null && !Array.isArray(preferences) ? (preferences as Record<string, unknown>) : {};
  return { ...base, [TOUR_PREF_KEY]: status };
}

/** Apakah tur boleh otomatis muncul: belum pernah selesai/dilewati dan onboarding selesai dalam TOUR_RECENT_DAYS terakhir. */
export function tourEligible(input: { preferences: unknown; onboardedAt: string | null | undefined; now: number }): boolean {
  if (tourStatus(input.preferences) !== null) return false;
  if (!input.onboardedAt) return false;
  const at = Date.parse(input.onboardedAt);
  if (!Number.isFinite(at)) return false;
  const ageDays = (input.now - at) / 86_400_000;
  return ageDays >= -1 && ageDays <= TOUR_RECENT_DAYS;
}

/** Apakah path ini tempat tur dimulai (Peta Belajar). */
export function isTourStartPath(pathname: string): boolean {
  const p = pathname.split("?")[0];
  return TOUR_START_PATHS.some((s) => p === s || p === s + "/");
}

export interface ResolvedStep {
  id: string;
  /** Nilai data-tour yang dipakai untuk menyorot. */
  target: string;
  text: string;
}

/**
 * Langkah yang benar-benar bisa disorot: target yang tidak ada (mis. layar sempit tidak punya Sidebar) dilewati, bukan galat.
 * `isPresent(name)` memberi tahu apakah elemen dengan data-tour itu ada dan terlihat.
 */
export function resolveSteps(isPresent: (name: string) => boolean, steps: readonly TourStep[] = TOUR_STEPS): ResolvedStep[] {
  const out: ResolvedStep[] = [];
  for (const step of steps) {
    const hit = step.targets.find((t) => isPresent(t.name));
    if (hit) out.push({ id: step.id, target: hit.name, text: hit.text ?? step.text });
  }
  return out;
}

/** tourEligible dengan jam sekarang; dipanggil dari server (layout), bukan dari badan komponen. */
export function tourEligibleNow(preferences: unknown, onboardedAt: string | null | undefined): boolean {
  return tourEligible({ preferences, onboardedAt, now: Date.now() });
}
