// Menerapkan kaitan CEFR (content/cefr/mapping.json) ke Supabase: UPDATE per slug hanya kolom CEFR baru (migrasi 0029)
// dan upsert bank deskriptor. DRY-RUN adalah bawaan: tanpa --apply tidak ada yang ditulis dan tidak butuh koneksi.
//
// Pakai:
//   node scripts/apply-cefr-mapping.mts                       # dry-run: laporan jumlah baris yang akan diubah
//   node scripts/apply-cefr-mapping.mts --apply --confirm-host <host>
//        butuh NEXT_PUBLIC_SUPABASE_URL (atau SUPABASE_URL) dan SUPABASE_SERVICE_ROLE_KEY di lingkungan; <host> harus sama
//        dengan host URL itu (penahan agar tidak tertulis ke database yang salah). Koordinator yang menjalankannya ke produksi.
//
// Skrip ini TIDAK menyentuh body_md, objectives, summary_md, task, sources, reviewed_at pelajaran (C7).
import fs from "node:fs";
import path from "node:path";

export const CEFR_SOURCE_URL = "https://rm.coe.int/cefr-companion-volume-with-new-descriptors-2020/16809ea0d4";

/** Satu-satunya kolom yang boleh ditulis ke study_lessons dan course_units. */
export const LESSON_COLUMNS = ["cefr_kind", "cefr_level", "cefr_label_path", "cefr_ui", "cefr_descriptors", "cefr_related"] as const;
export const UNIT_COLUMNS = ["cefr_kind", "cefr_ref_level", "cefr_label_path", "cefr_ui", "cefr_descriptors", "reviewed_at"] as const;

interface BankEntry {
  id: string;
  skala: string;
  level: string;
  sublevel?: string | null;
  ringkasan: string;
  halaman: number;
  halaman_jenis?: string;
}
interface MappedItem {
  jenis: string;
  level?: string | null;
  descriptors?: { id: string }[];
  terkait?: { skala: string; sumber?: string }[];
  teks_ui?: string;
  label_jalur?: string;
}
export interface MappingFile {
  versi: string;
  bank: BankEntry[];
  lessons: Record<string, MappedItem>;
  units: Record<string, MappedItem>;
  subjects?: Record<string, unknown>;
  stages?: Record<string, unknown>;
}

export interface CefrPlan {
  bank: { id: string; scale: string; level: string; sublevel: string | null; summary_id: string; page: number; page_kind: string; source_url: string }[];
  lessons: { slug: string; patch: Record<string, unknown> }[];
  units: { slug: string; patch: Record<string, unknown> }[];
  problems: string[];
}

const KINDS = ["capaian", "prasyarat", "tidak_berlaku"];

/** Susun rencana tulis dan periksa mapping terhadap daftar slug DB. Murni: tidak membaca berkas atau jaringan. */
export function planCefrMapping(mapping: MappingFile, lessonSlugs: readonly string[], unitSlugs: readonly string[]): CefrPlan {
  const problems: string[] = [];
  const bankById = new Map(mapping.bank.map((b) => [b.id, b]));
  if (bankById.size !== mapping.bank.length) problems.push("bank: ada id ganda");
  const bank = mapping.bank.map((b) => ({
    id: b.id,
    scale: b.skala,
    level: b.level,
    sublevel: b.sublevel ?? null,
    summary_id: b.ringkasan,
    page: b.halaman,
    page_kind: b.halaman_jenis ?? "cetak",
    source_url: CEFR_SOURCE_URL,
  }));

  const expand = (where: string, item: MappedItem) => {
    const out: Record<string, unknown>[] = [];
    for (const d of item.descriptors ?? []) {
      const b = bankById.get(d.id);
      if (!b) {
        problems.push(`${where}: deskriptor ${d.id} tidak ada di bank`);
        continue;
      }
      out.push({ id: b.id, skala: b.skala, level: b.level, sublevel: b.sublevel ?? null, ringkasan: b.ringkasan, halaman: b.halaman, halaman_jenis: b.halaman_jenis ?? "cetak" });
    }
    return out;
  };

  const check = (where: string, item: MappedItem) => {
    if (!KINDS.includes(item.jenis)) problems.push(`${where}: jenis '${item.jenis}' tidak dikenal`);
    if (item.jenis === "capaian" && (!item.level || (item.descriptors ?? []).length === 0)) problems.push(`${where}: capaian wajib punya level dan deskriptor`);
    if (item.jenis === "prasyarat" && !item.level) problems.push(`${where}: prasyarat wajib punya level`);
    if (item.jenis === "tidak_berlaku" && item.level) problems.push(`${where}: tidak_berlaku tidak boleh punya level`);
  };

  const lessons = Object.entries(mapping.lessons).map(([slug, item]) => {
    check(`pelajaran ${slug}`, item);
    return {
      slug,
      patch: {
        cefr_kind: item.jenis,
        cefr_level: item.jenis === "tidak_berlaku" ? null : item.level ?? null,
        cefr_label_path: item.label_jalur ?? null,
        cefr_ui: item.teks_ui ?? null,
        cefr_descriptors: expand(`pelajaran ${slug}`, item),
        cefr_related: item.terkait ?? [],
      },
    };
  });
  const units = Object.entries(mapping.units).map(([slug, item]) => {
    check(`unit ${slug}`, item);
    return {
      slug,
      patch: {
        cefr_kind: item.jenis,
        cefr_ref_level: item.level ?? null,
        cefr_label_path: item.label_jalur ?? null,
        cefr_ui: item.teks_ui ?? null,
        cefr_descriptors: expand(`unit ${slug}`, item),
        reviewed_at: `${mapping.versi}T00:00:00Z`,
      },
    };
  });

  const lessonSet = new Set(lessonSlugs);
  const unitSet = new Set(unitSlugs);
  for (const l of lessons) if (!lessonSet.has(l.slug)) problems.push(`pelajaran ${l.slug}: slug tidak ada di DB`);
  for (const u of units) if (!unitSet.has(u.slug)) problems.push(`unit ${u.slug}: slug tidak ada di DB`);
  const mappedLessons = new Set(lessons.map((l) => l.slug));
  for (const s of lessonSlugs) if (!mappedLessons.has(s)) problems.push(`pelajaran ${s}: ada di DB tetapi belum dipetakan`);
  const mappedUnits = new Set(units.map((u) => u.slug));
  for (const s of unitSlugs) if (!mappedUnits.has(s)) problems.push(`unit ${s}: ada di DB tetapi belum dipetakan`);

  return { bank, lessons, units, problems };
}

export function readSlugDb(file: string): string[] {
  return fs
    .readFileSync(file, "utf8")
    .split(/\r?\n/)
    .map((l) => l.trim().split("|")[2])
    .filter(Boolean);
}

/** Slug unit Kursus Dasar dari migrasi 0013 dan 0020 (sumber yang sama dengan produksi). */
export function readUnitSlugs(repo: string): string[] {
  const out: string[] = [];
  for (const f of ["0013_course_units.sql", "0020_beginner_units.sql"]) {
    const p = path.join(repo, "supabase/migrations", f);
    if (!fs.existsSync(p)) continue;
    for (const m of fs.readFileSync(p, "utf8").matchAll(/^\s*\('([a-z0-9-]+)',\s*'[^']*',\s*'A[0-2]'/gm)) out.push(m[1]);
  }
  return Array.from(new Set(out));
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const repo = path.resolve(import.meta.dirname, "..");
  const mapping = JSON.parse(fs.readFileSync(arg("--mapping") ?? path.join(repo, "content/cefr/mapping.json"), "utf8")) as MappingFile;
  const lessonSlugs = readSlugDb(arg("--slugs") ?? path.join(repo, "content/cefr/slug-db.txt"));
  const unitSlugs = readUnitSlugs(repo);
  const plan = planCefrMapping(mapping, lessonSlugs, unitSlugs);

  console.log(`Mapping versi ${mapping.versi}`);
  console.log(`Bank deskriptor yang di-upsert : ${plan.bank.length}`);
  console.log(`Pelajaran yang akan diubah     : ${plan.lessons.length}  (capaian ${plan.lessons.filter((l) => l.patch.cefr_kind === "capaian").length}, prasyarat ${plan.lessons.filter((l) => l.patch.cefr_kind === "prasyarat").length}, tidak_berlaku ${plan.lessons.filter((l) => l.patch.cefr_kind === "tidak_berlaku").length})`);
  console.log(`Unit yang akan diubah          : ${plan.units.length}`);
  console.log(`Kolom pelajaran yang ditulis   : ${LESSON_COLUMNS.join(", ")}`);
  console.log(`Kolom unit yang ditulis        : ${UNIT_COLUMNS.join(", ")}`);
  console.log("Tidak disentuh                 : body_md, objectives, summary_md, task, sources, reviewed_at pelajaran");
  if (plan.problems.length) {
    console.error(`\n${plan.problems.length} masalah:\n- ${plan.problems.join("\n- ")}`);
    process.exit(1);
  }
  if (!process.argv.includes("--apply")) {
    console.log("\nDRY-RUN: tidak ada yang ditulis. Tambahkan --apply --confirm-host <host> untuk menulis.");
    return;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("--apply butuh NEXT_PUBLIC_SUPABASE_URL (atau SUPABASE_URL) dan SUPABASE_SERVICE_ROLE_KEY.");
  const host = new URL(url).host;
  if (arg("--confirm-host") !== host) throw new Error(`--confirm-host harus sama dengan host tujuan (${host}). Tidak ada yang ditulis.`);
  const { createClient } = await import("@supabase/supabase-js");
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  console.log(`\nMenulis ke ${host} ...`);
  for (let i = 0; i < plan.bank.length; i += 50) {
    const { error } = await db.from("cefr_descriptors").upsert(plan.bank.slice(i, i + 50), { onConflict: "id" });
    if (error) throw new Error(`upsert bank gagal: ${error.message}`);
  }
  for (const l of plan.lessons) {
    const { error } = await db.from("study_lessons").update(l.patch).eq("slug", l.slug);
    if (error) throw new Error(`update pelajaran ${l.slug} gagal: ${error.message}`);
  }
  for (const u of plan.units) {
    const { error } = await db.from("course_units").update(u.patch).eq("slug", u.slug);
    if (error) throw new Error(`update unit ${u.slug} gagal: ${error.message}`);
  }
  console.log(`Selesai: ${plan.bank.length} deskriptor, ${plan.lessons.length} pelajaran, ${plan.units.length} unit.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
