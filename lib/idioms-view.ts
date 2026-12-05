// Tampilan Idiom kurasi (spek 14, A4 K0-B): fungsi murni untuk daftar kurasi (user_id NULL) dan idiom milik pengguna.

export interface IdiomSourceRef {
  judul?: string;
  url?: string;
  diakses?: string;
}

export interface IdiomRow {
  id: string;
  user_id?: string | null;
  idiom: string;
  meaning?: string | null;
  meaning_id?: string | null;
  example_sentence?: string | null;
  origin?: string | null;
  cefr_level?: string | null;
  level_basis?: string | null;
  register?: string | null;
  sources?: IdiomSourceRef[] | null;
  status?: string | null;
}

export const IDIOM_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

/** Kurasi = tanpa pemilik dan terbit. Idiom milikku = punya pemilik. */
export function splitIdioms(rows: IdiomRow[]): { curated: IdiomRow[]; mine: IdiomRow[] } {
  const curated = rows.filter((r) => !r.user_id && (r.status ?? "published") === "published").sort((a, b) => a.idiom.localeCompare(b.idiom));
  const mine = rows.filter((r) => !!r.user_id);
  return { curated, mine };
}

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9\s]+/g, " ").replace(/\s+/g, " ").trim();

/** Saring menurut level (null = semua) dan kata kunci (idiom, arti Indonesia, arti Inggris, contoh); semua kata harus cocok. */
export function filterCurated(list: IdiomRow[], opts: { level?: string | null; q?: string | null } = {}): IdiomRow[] {
  const tokens = norm(opts.q ?? "").split(" ").filter(Boolean);
  return list.filter((r) => {
    if (opts.level && (r.cefr_level ?? "") !== opts.level) return false;
    if (tokens.length === 0) return true;
    const hay = norm(`${r.idiom} ${r.meaning_id ?? ""} ${r.meaning ?? ""} ${r.example_sentence ?? ""}`);
    return tokens.every((t) => hay.includes(t));
  });
}

/** Level yang ada di daftar, berurutan A1..C2, untuk tombol saring (kelompok kosong tidak ditampilkan). */
export function levelsPresent(list: IdiomRow[]): string[] {
  const have = new Set(list.map((r) => r.cefr_level).filter(Boolean) as string[]);
  return IDIOM_LEVELS.filter((l) => have.has(l));
}

/** "B1" atau "B1 (perkiraan)" bila level hanya perkiraan; null bila tanpa level. */
export function levelLabel(r: Pick<IdiomRow, "cefr_level" | "level_basis">): string | null {
  if (!r.cefr_level) return null;
  return r.level_basis === "perkiraan" ? `${r.cefr_level} (perkiraan)` : r.cefr_level;
}

const REGISTER_LABELS: Record<string, string> = { informal: "Informal", netral: "Netral", formal: "Formal" };
export function registerLabel(v: string | null | undefined): string | null {
  return v && REGISTER_LABELS[v] ? REGISTER_LABELS[v] : null;
}

/** Tautan sumber yang aman (hanya https), dengan nama kamus singkat dari judul ("Cambridge Dictionary: in a hurry" menjadi "Cambridge Dictionary"). */
export function sourceLinks(r: Pick<IdiomRow, "sources">): { name: string; url: string }[] {
  const out: { name: string; url: string }[] = [];
  const seen = new Set<string>();
  for (const s of r.sources ?? []) {
    if (!s || typeof s.url !== "string") continue;
    let u: URL;
    try {
      u = new URL(s.url);
    } catch {
      continue;
    }
    if (u.protocol !== "https:" || seen.has(u.href)) continue;
    seen.add(u.href);
    const name = (s.judul ?? "").split(":")[0].trim() || u.hostname.replace(/^www\./, "");
    out.push({ name, url: u.href });
  }
  return out;
}

/** Hitungan untuk Kata: kurasi ditambah milikku. */
export function countIdioms(rows: IdiomRow[]): number {
  const { curated, mine } = splitIdioms(rows);
  return curated.length + mine.length;
}
