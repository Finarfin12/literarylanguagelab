// lib/ai/routing-rules.ts
// Aturan murni untuk routing fitur AI (tanpa akses DB, bisa diuji): model mana yang boleh dipilih,
// cakupan aksi massal, peringatan rute ke model hilang, dan pemilihan model vision tanpa hardcode.

import { AI_FEATURES, type AIFeature, type AICapability } from "./features";

export interface RoutableModel {
  id: string;
  capabilities: string[];
  /** Model aktif DAN provider-nya aktif. */
  available: boolean;
}

/** Model yang boleh dipilih untuk sebuah fitur: aktif dan punya kemampuan yang dibutuhkan. */
export function eligibleModels<T extends RoutableModel>(feature: Pick<AIFeature, "requires">, models: T[]): T[] {
  return models.filter((m) => m.available && m.capabilities.includes(feature.requires));
}

export interface BulkScope {
  /** Satu atau beberapa kunci fitur. */
  keys?: string[];
  /** Semua fitur dalam grup ini (mis. "Reader"). */
  group?: string;
  /** Semua fitur yang membutuhkan kemampuan ini (mis. "text"). */
  requires?: AICapability;
}

/** Fitur yang kena aksi massal. Cakupan kosong = galat (tidak pernah "semua" secara diam-diam). */
export function featuresForScope(scope: BulkScope, features: AIFeature[] = AI_FEATURES): AIFeature[] {
  const wantKeys = scope.keys && scope.keys.length > 0 ? new Set(scope.keys) : null;
  if (!wantKeys && !scope.group && !scope.requires) throw new Error("Tentukan fitur (feature_key/keys), grup, atau kemampuan yang dibutuhkan.");
  return features.filter(
    (f) => (!wantKeys || wantKeys.has(f.key)) && (!scope.group || f.group === scope.group) && (!scope.requires || f.requires === scope.requires)
  );
}

export interface RouteLike {
  modelId: string | null;
  fallbackModelId: string | null;
}

/** Peringatan untuk satu rute: model utama/cadangan nonaktif, hilang dari provider, atau tidak punya kemampuan. */
export function routeWarnings(feature: Pick<AIFeature, "requires" | "label">, route: RouteLike | undefined, models: RoutableModel[]): string[] {
  if (!route || (!route.modelId && !route.fallbackModelId)) return [];
  const byId = new Map(models.map((m) => [m.id, m]));
  const out: string[] = [];
  const check = (id: string | null, role: "utama" | "cadangan") => {
    if (!id) return;
    const m = byId.get(id);
    if (!m) out.push(`Model ${role} sudah dihapus.`);
    else if (!m.available) out.push(`Model ${role} nonaktif atau hilang dari provider${role === "utama" && route.fallbackModelId ? "; fitur memakai model cadangan." : "."}`);
    else if (!m.capabilities.includes(feature.requires)) out.push(`Model ${role} tidak punya kemampuan '${feature.requires}'.`);
  };
  check(route.modelId, "utama");
  check(route.fallbackModelId, "cadangan");
  return out;
}

/** Urutan percobaan saat resolve: utama bila tersedia; kalau tidak, cadangan menjadi utama. */
export function pickRouteTargets<T>(primary: T | undefined, fallback: T | undefined): { primary: T; fallback?: T } | null {
  if (primary) return { primary, fallback };
  if (fallback) return { primary: fallback };
  return null;
}

/** Model vision pertama yang tersedia (urutan masukan dipertahankan). Tanpa nama model yang ditulis di kode. */
export function firstVisionModel<T extends RoutableModel>(models: T[]): T | undefined {
  return models.find((m) => m.available && m.capabilities.includes("vision"));
}

export const NO_VISION_MODEL_MESSAGE =
  "Belum ada model dengan kemampuan vision yang aktif. Buka Admin → Model, ambil model dari provider, lalu centang kemampuan Vision (atau pilih model di Routing Fitur untuk OCR).";

export interface ModelForValidation {
  id: string;
  model_id: string;
  capabilities: string[] | null;
  is_active?: boolean;
}

/** Galat bila model/cadangan tidak cocok untuk fitur (kemampuan, nonaktif, sama dengan utama); null = boleh. */
export function validateRouteModels(
  feature: Pick<AIFeature, "requires" | "label">,
  primary: ModelForValidation | null,
  fallback: ModelForValidation | null
): string | null {
  if (primary && fallback && primary.id === fallback.id) return "Model cadangan harus berbeda dari model utama.";
  for (const [role, m] of [["utama", primary], ["cadangan", fallback]] as const) {
    if (!m) continue;
    if (m.is_active === false) return `Model ${role} ${m.model_id} nonaktif.`;
    if (!(m.capabilities || []).includes(feature.requires)) {
      return `Model ${m.model_id} tidak punya kemampuan '${feature.requires}' yang dibutuhkan ${feature.label}.`;
    }
  }
  return null;
}
