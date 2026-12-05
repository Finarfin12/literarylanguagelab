// Akses database Kursus Dasar (Fase 16). Hanya untuk server. Semua fungsi menangani migrasi 0013 yang belum dijalankan
// (`available: false`, bukan error).
import type { SupabaseClient } from "@supabase/supabase-js";
import { isMissingSchema } from "@/lib/skill-evidence";
import { parseSteps, readySteps, type CourseStep, type UnitProgressLike } from "@/lib/course";
import { isMissingCefrSchema, parseCefrInfo, type CefrInfo } from "@/lib/cefr-data";

export interface CourseUnitRow {
  slug: string;
  title: string;
  cefr_level: string;
  sort_order: number;
  theme_id: string | null;
  intro_id: string;
  steps: unknown;
  status: "draft" | "published";
}

export interface CourseUnit extends Omit<CourseUnitRow, "steps"> {
  steps: CourseStep[];
  ready_steps: number;
  /** Rujukan CEFR unit (migrasi 0029); null bila kolomnya belum ada atau unit belum dipetakan. */
  cefr?: CefrInfo | null;
  /** Level CEFR yang dirujuk unit (bukan level kursus A0-A2 di cefr_level). */
  cefr_ref?: string | null;
  reviewed_at?: string | null;
}

type DbRes = { data: unknown; error: { code?: string; message: string } | null };
const UNIT_COLUMNS = "slug, title, cefr_level, sort_order, theme_id, intro_id, steps, status";
const CEFR_UNIT_COLUMNS = "cefr_kind, cefr_ref_level, cefr_label_path, cefr_ui, cefr_descriptors, reviewed_at";

export function toUnit(row: CourseUnitRow): CourseUnit {
  const steps = parseSteps(row.steps);
  const cefr = parseCefrInfo(row as unknown as Record<string, unknown>, "cefr_ref_level");
  const ext = row as unknown as { cefr_ref_level?: unknown; reviewed_at?: unknown };
  return { ...row, steps, ready_steps: readySteps(steps), cefr, cefr_ref: typeof ext.cefr_ref_level === "string" ? ext.cefr_ref_level : null, reviewed_at: typeof ext.reviewed_at === "string" ? ext.reviewed_at : null };
}

/** Semua unit yang boleh dilihat pengguna ini (RLS: pengguna biasa hanya unit terbit, admin semuanya). */
export async function loadUnits(supabase: SupabaseClient): Promise<{ available: boolean; units: CourseUnit[] }> {
  let res: DbRes = await supabase.from("course_units").select(`${UNIT_COLUMNS}, ${CEFR_UNIT_COLUMNS}`).order("sort_order", { ascending: true });
  if (res.error && isMissingCefrSchema(res.error)) res = await supabase.from("course_units").select(UNIT_COLUMNS).order("sort_order", { ascending: true });
  const { data, error } = res;
  if (error) {
    if (!isMissingSchema(error)) console.error("loadUnits gagal:", error.message);
    return { available: false, units: [] };
  }
  return { available: true, units: ((data || []) as CourseUnitRow[]).map(toUnit) };
}

export async function loadUnit(supabase: SupabaseClient, slug: string): Promise<{ available: boolean; unit: CourseUnit | null }> {
  let res: DbRes = await supabase.from("course_units").select(`${UNIT_COLUMNS}, ${CEFR_UNIT_COLUMNS}`).eq("slug", slug).maybeSingle();
  if (res.error && isMissingCefrSchema(res.error)) res = await supabase.from("course_units").select(UNIT_COLUMNS).eq("slug", slug).maybeSingle();
  const { data, error } = res;
  if (error) return { available: !isMissingSchema(error), unit: null };
  return { available: true, unit: data ? toUnit(data as CourseUnitRow) : null };
}

export async function loadUnitProgress(supabase: SupabaseClient, userId: string): Promise<UnitProgressLike[]> {
  const { data, error } = await supabase.from("unit_progress").select("unit_slug, step_index, completed_at").eq("user_id", userId);
  return error ? [] : ((data || []) as UnitProgressLike[]);
}
