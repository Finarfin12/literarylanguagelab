// Data dan teks tampilan kaitan CEFR (spek 10 dan 11, C5-C8). Murni, tanpa akses database; diuji di tests/cefr-ui.test.mts.
// Tiga jenis kaitan: capaian (level + deskriptor yang dilatih), prasyarat (level bahasa Inggris yang disarankan), tidak_berlaku
// (pelajaran bahasa Indonesia). Teks UI selalu "Mengacu CEFR", bukan "bersertifikat" atau "setara".

export type CefrKind = "capaian" | "prasyarat" | "tidak_berlaku";

export interface CefrDescriptor {
  id: string;
  skala: string;
  level: string;
  sublevel?: string | null;
  ringkasan: string;
  halaman: number;
  /** "cetak" = nomor halaman tercetak di buku (bukan nomor halaman PDF). */
  halaman_jenis?: string;
}

export interface CefrRelated {
  skala: string;
  sumber?: string;
}

export interface CefrInfo {
  kind: CefrKind;
  level: string | null;
  /** Label jalur produk bila berbeda dari level CEFR (unit bunyi-huruf: "A0" = jalur mulai dari nol, rujukannya A1). */
  labelPath: string | null;
  ui: string | null;
  descriptors: CefrDescriptor[];
  related: CefrRelated[];
}

export const CEFR_SOURCE_TITLE = "CEFR Companion Volume 2020";
export const CEFR_SOURCE_URL = "https://rm.coe.int/cefr-companion-volume-with-new-descriptors-2020/16809ea0d4";
/**
 * PDF resmi CV 2020, diperiksa 5 Desember 2026: hlm. cetak 54 = halaman PDF 54,
 * hlm. cetak 98 = halaman PDF 98. Nomor halaman PDF berbasis satu, jadi selisihnya nol.
 */
export const CEFR_PDF_PAGE_OFFSET: number | null = 0;
export const CEFR_NOT_CERTIFICATION = "Mengacu CEFR, bukan sertifikasi.";
export const CEFR_NOT_APPLICABLE = "Pelajaran bahasa Indonesia, tidak diukur dengan CEFR bahasa Inggris";

const KINDS: readonly string[] = ["capaian", "prasyarat", "tidak_berlaku"];
const MISSING = ["42703", "42P01", "PGRST204", "PGRST205"];

/** Kolom CEFR belum ada (migrasi 0029 belum dijalankan)? Dipakai pemuat data untuk jatuh ke kueri lama. */
export function isMissingCefrSchema(error: { code?: string } | null | undefined): boolean {
  return !!error?.code && MISSING.includes(error.code);
}

const asArray = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);

function cleanDescriptor(raw: unknown): CefrDescriptor | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const id = str(r.id);
  const skala = str(r.skala);
  const level = str(r.level);
  const ringkasan = str(r.ringkasan);
  const halaman = Number(r.halaman);
  if (!id || !skala || !level || !ringkasan || !Number.isInteger(halaman) || halaman < 1) return null;
  return { id, skala, level, sublevel: str(r.sublevel), ringkasan, halaman, halaman_jenis: str(r.halaman_jenis) ?? "cetak" };
}

/**
 * Baca kolom CEFR dari satu baris pelajaran/unit. `levelKey` = kolom level ("cefr_level" untuk pelajaran, "cefr_ref_level" untuk unit).
 * null bila kolom belum ada atau jenisnya tidak dikenal: blok CEFR tidak tampil.
 */
export function parseCefrInfo(row: Record<string, unknown> | null | undefined, levelKey: "cefr_level" | "cefr_ref_level" = "cefr_level"): CefrInfo | null {
  if (!row) return null;
  const kind = row.cefr_kind;
  if (typeof kind !== "string" || !KINDS.includes(kind)) return null;
  return {
    kind: kind as CefrKind,
    level: str(row[levelKey]),
    labelPath: str(row.cefr_label_path),
    ui: str(row.cefr_ui),
    descriptors: asArray<unknown>(row.cefr_descriptors).map(cleanDescriptor).filter((d): d is CefrDescriptor => d !== null),
    related: asArray<unknown>(row.cefr_related)
      .map((r) => (typeof r === "object" && r !== null ? { skala: str((r as Record<string, unknown>).skala), sumber: str((r as Record<string, unknown>).sumber) } : null))
      .filter((r): r is { skala: string; sumber: string | null } => !!r && !!r.skala)
      .map((r) => ({ skala: r.skala, ...(r.sumber ? { sumber: r.sumber } : {}) })),
  };
}

/** Lencana: "Mengacu CEFR B1", "Disarankan mulai dari level B2", atau catatan tidak berlaku; unit jalur A0: "A1 · jalur mulai dari nol". */
export function cefrBadgeText(info: CefrInfo, scope: "lesson" | "unit" = "lesson"): string {
  if (info.kind === "tidak_berlaku") return CEFR_NOT_APPLICABLE;
  if (info.kind === "prasyarat") return info.level ? `Disarankan mulai dari level ${info.level}` : "Prasyarat level bahasa Inggris";
  if (!info.level) return "Mengacu CEFR";
  if (scope === "unit" && info.labelPath === "A0") return `${info.level} · jalur mulai dari nol`;
  return `Mengacu CEFR ${info.level}`;
}

/** Baris "Terkait: Processing text, B2" untuk prasyarat; kosong bila tidak ada. */
export function cefrRelatedText(info: CefrInfo): string | null {
  if (info.kind !== "prasyarat" || info.related.length === 0) return null;
  return `Terkait: ${info.related.map((r) => r.skala).join("; ")}`;
}

/** "CEFR Companion Volume 2020, hlm. 54" (halaman cetak). */
export function descriptorSourceText(d: CefrDescriptor): string {
  return `${CEFR_SOURCE_TITLE}, hlm. ${d.halaman}`;
}

/** Tautan ke PDF resmi; #page hanya bila selisih halaman PDF terhadap halaman cetak sudah diverifikasi. */
export function descriptorPdfUrl(d: CefrDescriptor, offset: number | null = CEFR_PDF_PAGE_OFFSET): string {
  return offset === null ? CEFR_SOURCE_URL : `${CEFR_SOURCE_URL}#page=${d.halaman + offset}`;
}

/** "Terakhir diperiksa: 4 Desember 2026 · Tim LLL"; null bila tanggal kosong atau rusak (C6). */
export function reviewedAtText(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return null;
  const text = new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return `Terakhir diperiksa: ${text} · Tim LLL`;
}
