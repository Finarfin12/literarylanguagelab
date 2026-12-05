// Pencarian isi materi (K18): Ctrl+K → "Cari di materi". Fungsi murni untuk menormalkan kata kunci, memeriksa unit
// Kursus Dasar, dan memotong cuplikan; query database ada di app/api/materi/search/route.ts. Diuji di tests/material-search.test.mts.

export const MATERIAL_QUERY_MIN = 2;
export const MATERIAL_QUERY_MAX = 80;

export interface MaterialHit {
  kind: "unit" | "lesson";
  title: string;
  href: string;
  /** Kode modul (mis. "A1.3") bila diketahui; tidak ada untuk pelajaran. */
  code?: string;
  /** Nama tempat hasil: "Kursus Dasar · A1" atau judul mata pelajaran. */
  where: string;
  snippet: string;
  /** true bila judulnya cocok (diurutkan lebih dulu). */
  inTitle: boolean;
}

/** Rapikan kata kunci: spasi ganda dibuang, dipotong ke batas; null bila terlalu pendek atau bukan teks. */
export function cleanMaterialQuery(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const q = raw.replace(/\s+/g, " ").trim();
  if (q.length < MATERIAL_QUERY_MIN || q.length > MATERIAL_QUERY_MAX) return null;
  return q;
}

/** Huruf kecil dan tanpa aksen, untuk pencocokan yang tidak peka huruf besar. */
export function foldText(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/** Lolos-kan karakter khusus LIKE agar kata kunci dicari apa adanya (dipakai pada .ilike di database). */
export function escapeLike(q: string): string {
  return q.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/** Buang penanda markup pelajaran dan Markdown ringan supaya cuplikan terbaca. */
export function plainText(md: string): string {
  return md
    .replace(/```[a-z]*\n?/g, " ")
    .replace(/\{\{([^{}|]+)\|[^{}]*\}\}/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_`>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Cuplikan sekitar kemunculan pertama kata kunci (tidak peka huruf besar); awal teks bila tidak ditemukan. */
export function snippetAround(text: string, q: string, radius = 70): string {
  const plain = plainText(text);
  if (!plain) return "";
  const at = foldText(plain).indexOf(foldText(q));
  if (at < 0) return plain.length > radius * 2 ? plain.slice(0, radius * 2).trimEnd() + "…" : plain;
  const from = Math.max(0, at - radius);
  const to = Math.min(plain.length, at + q.length + radius);
  return (from > 0 ? "…" : "") + plain.slice(from, to).trim() + (to < plain.length ? "…" : "");
}

interface UnitLike {
  slug: string;
  title: string;
  cefr_level: string;
  intro_id?: string;
  steps?: unknown;
}

/** Teks yang bisa dicari dari sebuah unit: judul, pengantar, serta kata, judul langkah, bacaan, dan kalimat di langkahnya. */
export function unitSearchText(unit: UnitLike): string {
  const parts: string[] = [unit.intro_id ?? ""];
  if (Array.isArray(unit.steps)) {
    for (const s of unit.steps as Record<string, unknown>[]) {
      if (typeof s?.title === "string") parts.push(s.title);
      if (typeof s?.content === "string") parts.push(s.content);
      if (typeof s?.text === "string") parts.push(s.text);
      if (Array.isArray(s?.sentences)) parts.push(...(s.sentences as unknown[]).filter((x): x is string => typeof x === "string"));
      if (Array.isArray(s?.items)) {
        for (const it of s.items as Record<string, unknown>[]) {
          for (const k of ["word", "meaning_id", "definition_en"]) if (typeof it?.[k] === "string") parts.push(it[k] as string);
        }
      }
    }
  }
  return parts.join(" ");
}

/** Unit yang cocok dengan kata kunci (judul atau isi). `codeOf` memberi kode modul bila ada. */
export function matchUnits(units: readonly UnitLike[], q: string, codeOf?: (slug: string) => string | undefined): MaterialHit[] {
  const f = foldText(q);
  const hits: MaterialHit[] = [];
  for (const u of units) {
    const inTitle = foldText(u.title).includes(f);
    const body = unitSearchText(u);
    if (!inTitle && !foldText(body).includes(f)) continue;
    hits.push({
      kind: "unit",
      title: u.title,
      href: `/kursus/${u.slug}`,
      code: codeOf?.(u.slug),
      where: `Kursus Dasar · ${u.cefr_level}`,
      snippet: inTitle ? snippetAround(u.intro_id ?? u.title, q) : snippetAround(body, q),
      inTitle,
    });
  }
  return hits;
}

/** Urutan hasil: judul cocok lebih dulu, lalu urutan asal; dipotong ke `limit`. */
export function rankHits(hits: readonly MaterialHit[], limit = 12): MaterialHit[] {
  return hits
    .map((h, i) => ({ h, i }))
    .sort((a, b) => Number(b.h.inTitle) - Number(a.h.inTitle) || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.h);
}
