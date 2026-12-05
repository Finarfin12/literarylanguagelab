// lib/mcp/tools/helpers.ts
// Pembantu bersama untuk alat MCP: galat Supabase -> ToolError, select yang tahan kolom belum ada, escape pencarian.

import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import type { JsonSchema } from "../schema";
import { ToolError } from "../types";

const MISSING_COLUMN_OR_TABLE = new Set(["42703", "42P01", "PGRST204", "PGRST205", "PGRST200"]);

export function isMissingSchema(error: PostgrestError | null | undefined): boolean {
  return !!error && MISSING_COLUMN_OR_TABLE.has(error.code);
}

export function dbFail(error: PostgrestError, what: string): never {
  if (isMissingSchema(error)) {
    throw new ToolError(`${what}: the database is missing a column or table this needs (a migration is probably not applied yet). Detail: ${error.message}`);
  }
  if (error.code === "23505") throw new ToolError(`${what}: duplicate value (unique constraint).`);
  if (error.code === "23503") throw new ToolError(`${what}: still referenced by other rows.`);
  if (error.code === "23514") throw new ToolError(`${what}: a value violates a database check constraint. Detail: ${error.message}`);
  throw new ToolError(`${what}: ${error.message}`);
}

/** Escape karakter khusus pola ilike/or PostgREST. */
export function likePattern(q: string): string {
  return `%${q.replace(/[\\%_,()]/g, " ").trim()}%`;
}

export function paging(args: Record<string, unknown>, max = 100, def = 50) {
  const limit = Math.min(typeof args.limit === "number" ? args.limit : def, max);
  const offset = typeof args.offset === "number" ? args.offset : 0;
  return { limit, offset };
}

export const pagingProps: Record<string, JsonSchema> = {
  limit: { type: "integer", minimum: 1, maximum: 200, description: "Max rows (default 50)." },
  offset: { type: "integer", minimum: 0, description: "Rows to skip." },
};

/** Ambil hanya kunci yang diizinkan dan bernilai terdefinisi. */
export function pickDefined(args: Record<string, unknown>, keys: string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of keys) if (args[k] !== undefined) out[k] = args[k];
  return out;
}

// Builder PostgREST bertipe sangat generik; alat MCP hanya merantai .eq/.ilike/.order/.range di atasnya.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type QueryBuilder = any;

/** Jalankan select dengan daftar kolom dari yang terlengkap ke yang paling dasar; pakai yang pertama berhasil. */
export async function selectWithFallback<T>(
  supabase: SupabaseClient,
  table: string,
  columnSets: string[],
  build: (q: QueryBuilder) => PromiseLike<{ data: unknown; error: PostgrestError | null; count?: number | null }>
): Promise<{ rows: T[]; count: number | null }> {
  let last: PostgrestError | null = null;
  for (const cols of columnSets) {
    const res = await build(supabase.from(table).select(cols, { count: "exact" }));
    if (!res.error) return { rows: (res.data || []) as T[], count: res.count ?? null };
    last = res.error;
    if (!isMissingSchema(res.error)) break;
  }
  return dbFail(last!, `Reading ${table}`);
}

export const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
export const STATUS_PUBLISH = ["draft", "published"];
export const wordCount = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);
