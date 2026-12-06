// Cache jawaban lensa di server (tabel lens_answers, hanya service role). Tabel belum dipasang / env kurang → dilewati diam-diam.
import { getServiceClient } from "@/lib/ai/admin-client";
import { isCacheable } from "./lens-cache";

export interface CachedLens { result: string; brief: string | null; source: string }

let tableMissing = false;

function isMissingTable(error: { code?: string; message?: string } | null): boolean {
  return !!error && (error.code === "42P01" || error.code === "PGRST205" || /lens_answers/.test(error.message ?? ""));
}

export async function getCachedLens(key: string): Promise<CachedLens | null> {
  const db = getServiceClient();
  if (!db || tableMissing) return null;
  try {
    const { data, error } = await db.from("lens_answers").select("result, brief, source").eq("cache_key", key).maybeSingle();
    if (error) {
      if (isMissingTable(error)) tableMissing = true;
      return null;
    }
    return data ? { result: data.result, brief: data.brief ?? null, source: data.source ?? "ai" } : null;
  } catch {
    return null;
  }
}

export async function putCachedLens(key: string, lens: string, promptVersion: string, value: CachedLens): Promise<void> {
  const db = getServiceClient();
  if (!db || tableMissing || !isCacheable(value.result)) return;
  try {
    const { error } = await db.from("lens_answers").upsert({
      cache_key: key,
      lens,
      prompt_version: promptVersion,
      result: value.result,
      brief: value.brief,
      source: value.source,
    });
    if (error && isMissingTable(error)) tableMissing = true;
  } catch {
    // cache hanyalah optimasi
  }
}
