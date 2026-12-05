// lib/ai/registry-ops.ts
// Operasi registry AI yang dipakai bersama oleh server action admin (UI) dan alat MCP admin:
// sinkron model dari provider, dan routing fitur (tunggal/massal). Menerima klien Supabase dari pemanggil
// (service role di MCP, klien admin di UI) sehingga mudah diuji dengan klien palsu. Tidak pernah membaca API key.

import type { SupabaseClient } from "@supabase/supabase-js";
import { capabilitiesForStorage, type CatalogModel } from "./capabilities";
import { getFeature, type AIFeature } from "./features";
import { listModelCatalog } from "./providers/openai-compatible";
import { validateRouteModels, type ModelForValidation } from "./routing-rules";

export const MAX_IMPORT = 200;

export interface SyncPreview {
  catalogCount: number;
  /** Ada di provider, belum terdaftar. */
  newModels: CatalogModel[];
  /** Terdaftar & aktif, tetapi tidak lagi dikembalikan provider. */
  missing: { id: string; model_id: string }[];
}

export interface SyncResult extends SyncPreview {
  applied: boolean;
  imported: string[];
  deactivated: string[];
  routesAffected: string[];
}

interface ModelRow {
  id: string;
  model_id: string;
  is_active: boolean;
  price_in?: number | null;
  price_out?: number | null;
}

async function existingModels(supabase: SupabaseClient, providerId: string): Promise<ModelRow[]> {
  const priced = await supabase.from("ai_models").select("id, model_id, is_active, price_in, price_out").eq("provider_id", providerId);
  if (!priced.error) return (priced.data || []) as ModelRow[];
  // Kolom harga baru ada setelah migrasi 0004.
  const plain = await supabase.from("ai_models").select("id, model_id, is_active").eq("provider_id", providerId);
  if (plain.error) throw new Error(plain.error.message);
  return (plain.data || []) as ModelRow[];
}

/** Bandingkan katalog provider dengan model terdaftar. Tidak menulis apa pun. */
export async function previewSync(
  supabase: SupabaseClient,
  provider: { id: string; base_url: string },
  apiKey: string | null,
  signal?: AbortSignal
): Promise<{ preview: SyncPreview; catalog: CatalogModel[]; existing: ModelRow[] }> {
  const catalog = await listModelCatalog(provider.base_url, apiKey, signal);
  const existing = await existingModels(supabase, provider.id);
  const known = new Set(existing.map((m) => m.model_id));
  const listed = new Set(catalog.map((m) => m.id));
  return {
    catalog,
    existing,
    preview: {
      catalogCount: catalog.length,
      newModels: catalog.filter((m) => !known.has(m.id)),
      missing: existing.filter((m) => m.is_active && !listed.has(m.model_id)).map((m) => ({ id: m.id, model_id: m.model_id })),
    },
  };
}

/**
 * Tambahkan model terpilih (kemampuan + harga dari metadata/tebakan) dan/atau nonaktifkan yang hilang.
 * `importIds` hanya menerima id yang benar-benar ada di katalog provider (klien tidak bisa menyisipkan kemampuan sendiri).
 */
export async function applySync(
  supabase: SupabaseClient,
  provider: { id: string; base_url: string },
  apiKey: string | null,
  opts: { importIds?: string[]; deactivateMissing?: boolean; signal?: AbortSignal }
): Promise<SyncResult> {
  const { preview, catalog, existing } = await previewSync(supabase, provider, apiKey, opts.signal);
  const byId = new Map(catalog.map((m) => [m.id, m]));
  const wanted = [...new Set((opts.importIds || []).map((s) => s.trim()).filter(Boolean))].slice(0, MAX_IMPORT);
  const known = new Set(existing.map((m) => m.model_id));
  const toImport = wanted.filter((id) => byId.has(id) && !known.has(id));

  const imported: string[] = [];
  if (toImport.length > 0) {
    const withPrice = toImport.map((id) => {
      const m = byId.get(id)!;
      return {
        provider_id: provider.id,
        model_id: id,
        label: m.label,
        capabilities: capabilitiesForStorage(m),
        price_in: m.priceIn,
        price_out: m.priceOut,
      };
    });
    let res = await supabase.from("ai_models").upsert(withPrice, { onConflict: "provider_id,model_id", ignoreDuplicates: true });
    if (res.error) {
      // Kolom harga baru ada setelah migrasi 0004.
      const plain = withPrice.map((r) => ({ provider_id: r.provider_id, model_id: r.model_id, label: r.label, capabilities: r.capabilities }));
      res = await supabase.from("ai_models").upsert(plain, { onConflict: "provider_id,model_id", ignoreDuplicates: true });
    }
    if (res.error) throw new Error(res.error.message);
    imported.push(...toImport);
  }

  const deactivated: string[] = [];
  let routesAffected: string[] = [];
  if (opts.deactivateMissing && preview.missing.length > 0) {
    const ids = preview.missing.map((m) => m.id);
    const { error } = await supabase.from("ai_models").update({ is_active: false }).in("id", ids);
    if (error) throw new Error(error.message);
    deactivated.push(...preview.missing.map((m) => m.model_id));
    const { data: routes } = await supabase.from("ai_feature_routes").select("feature_key, model_id, fallback_model_id");
    routesAffected = ((routes || []) as { feature_key: string; model_id: string | null; fallback_model_id: string | null }[])
      .filter((r) => (r.model_id && ids.includes(r.model_id)) || (r.fallback_model_id && ids.includes(r.fallback_model_id)))
      .map((r) => r.feature_key);
  }

  return { ...preview, applied: imported.length > 0 || deactivated.length > 0, imported, deactivated, routesAffected };
}

// ---------- Routing ----------

export interface RouteChange {
  featureKey: string;
  modelId: string | null;
  fallbackModelId: string | null;
  temperature?: number | null;
  maxTokens?: number | null;
}

export interface RouteApplyResult {
  updated: string[];
  skipped: { feature_key: string; reason: string }[];
}

/**
 * Terapkan model (+ cadangan) ke banyak fitur sekaligus. Fitur yang tidak cocok (kemampuan kurang, dsb.) dilewati
 * dengan alasan; sisanya tetap diterapkan. `temperature`/`maxTokens` hanya diubah bila diberikan.
 */
export async function applyRoutes(
  supabase: SupabaseClient,
  features: AIFeature[],
  change: { modelId: string | null; fallbackModelId: string | null; temperature?: number | null; maxTokens?: number | null }
): Promise<RouteApplyResult> {
  const ids = [change.modelId, change.fallbackModelId].filter((v): v is string => !!v);
  const found = new Map<string, ModelForValidation>();
  if (ids.length > 0) {
    const { data, error } = await supabase.from("ai_models").select("id, model_id, capabilities, is_active").in("id", ids);
    if (error) throw new Error(error.message);
    for (const m of (data || []) as ModelForValidation[]) found.set(m.id, m);
    for (const id of ids) if (!found.has(id)) throw new Error(`Model ${id} tidak ditemukan.`);
  }
  const primary = change.modelId ? found.get(change.modelId)! : null;
  const fallback = change.fallbackModelId ? found.get(change.fallbackModelId)! : null;

  const rows: Record<string, unknown>[] = [];
  const skipped: RouteApplyResult["skipped"] = [];
  for (const f of features) {
    const reason = validateRouteModels(f, primary, fallback);
    if (reason) {
      skipped.push({ feature_key: f.key, reason });
      continue;
    }
    const row: Record<string, unknown> = {
      feature_key: f.key,
      model_id: change.modelId,
      fallback_model_id: change.fallbackModelId,
      updated_at: new Date().toISOString(),
    };
    if (change.temperature !== undefined) row.temperature = change.temperature;
    if (change.maxTokens !== undefined) row.max_tokens = change.maxTokens;
    rows.push(row);
  }
  if (rows.length > 0) {
    const { error } = await supabase.from("ai_feature_routes").upsert(rows, { onConflict: "feature_key" });
    if (error) throw new Error(error.message);
  }
  return { updated: rows.map((r) => r.feature_key as string), skipped };
}

export function requireFeature(key: string): AIFeature {
  const f = getFeature(key);
  if (!f) throw new Error(`Fitur '${key}' tidak dikenal. Pakai list_feature_routes untuk melihat daftar fitur.`);
  return f;
}
