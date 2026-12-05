// lib/mcp/tools/ai.ts
// Alat MCP kelompok AI: penyedia, model, routing fitur, ringkasan pemakaian.
// TIDAK ADA alat yang membaca/menulis API key: kolom api_key_encrypted tidak pernah di-select, hanya api_key_hint.

import { AI_FEATURES, type AICapability } from "../../ai/features";
import { applyRoutes, applySync, previewSync, requireFeature } from "../../ai/registry-ops";
import { featuresForScope, routeWarnings } from "../../ai/routing-rules";
import { ToolError, type McpTool, type ToolContext } from "../types";
import { dbFail, likePattern, paging, pagingProps, pickDefined, selectWithFallback } from "./helpers";

const CAPS = ["text", "vision", "tools", "stt", "tts", "embedding"];
const PROVIDER_COLS = "id, name, type, base_url, api_key_hint, env_key_name, allow_private_network, is_active, created_at";

interface ProviderRow {
  id: string;
  name: string;
  base_url: string;
  api_key_encrypted?: string | null;
  env_key_name: string | null;
  allow_private_network: boolean;
  is_active: boolean;
}

/** Cari penyedia dari id (uuid) atau nama persis (tanpa membedakan huruf besar/kecil). */
async function findProvider(ctx: ToolContext, ref: string): Promise<ProviderRow> {
  const isId = /^[0-9a-fA-F-]{36}$/.test(ref);
  const { data, error } = await ctx.supabase
    .from("ai_providers")
    .select("id, name, base_url, api_key_encrypted, env_key_name, allow_private_network, is_active")
    .match(isId ? { id: ref } : {})
    .limit(50);
  if (error) dbFail(error, "Reading provider");
  const rows = ((data || []) as ProviderRow[]).filter((p) => (isId ? p.id === ref : p.name.toLowerCase() === ref.toLowerCase()));
  if (rows.length === 0) throw new ToolError(`Provider '${ref}' not found. Use list_providers.`);
  if (rows.length > 1) throw new ToolError(`Provider name '${ref}' is ambiguous; use its id.`);
  return rows[0];
}

/** Model dari id baris (uuid), atau {model_id, provider} bila ambigu. */
async function findModel(ctx: ToolContext, ref: { model?: unknown; provider?: unknown }) {
  const model = String(ref.model || "");
  if (/^[0-9a-fA-F-]{36}$/.test(model)) {
    const { data, error } = await ctx.supabase.from("ai_models").select("id, model_id, provider_id, capabilities, is_active").eq("id", model).maybeSingle();
    if (error) dbFail(error, "Reading model");
    if (!data) throw new ToolError(`Model id '${model}' not found. Use list_models.`);
    return data as { id: string; model_id: string; provider_id: string; capabilities: string[] | null; is_active: boolean };
  }
  let q = ctx.supabase.from("ai_models").select("id, model_id, provider_id, capabilities, is_active").eq("model_id", model);
  if (ref.provider) {
    const p = await findProvider(ctx, String(ref.provider));
    q = q.eq("provider_id", p.id);
  }
  const { data, error } = await q;
  if (error) dbFail(error, "Reading model");
  const rows = (data || []) as { id: string; model_id: string; provider_id: string; capabilities: string[] | null; is_active: boolean }[];
  if (rows.length === 0) throw new ToolError(`Model '${model}' not found. Use list_models (and sync_provider_models to import it).`);
  if (rows.length > 1) throw new ToolError(`Model '${model}' exists under several providers; pass 'provider' or the model row id.`);
  return rows[0];
}

const list_providers: McpTool = {
  name: "list_providers",
  description: "List AI providers: name, base_url, whether a key is set (hint only, never the key), active flag. Keys cannot be read or changed through MCP.",
  write: false,
  inputSchema: { type: "object", additionalProperties: false, properties: {} },
  async handler(_args, { supabase }) {
    const { data, error } = await supabase.from("ai_providers").select(PROVIDER_COLS).order("created_at");
    if (error) dbFail(error, "Reading providers");
    const { data: models } = await supabase.from("ai_models").select("provider_id, is_active");
    const counts = new Map<string, { total: number; active: number }>();
    for (const m of (models || []) as { provider_id: string; is_active: boolean }[]) {
      const c = counts.get(m.provider_id) || { total: 0, active: 0 };
      c.total++;
      if (m.is_active) c.active++;
      counts.set(m.provider_id, c);
    }
    return { data: { providers: (data || []).map((p) => ({ ...p, has_key: Boolean(p.api_key_hint || p.env_key_name), models: counts.get(p.id) || { total: 0, active: 0 } })) } };
  },
};

const list_models: McpTool = {
  name: "list_models",
  description: "List registered AI models with provider, capabilities (text, vision, tools, stt, tts, embedding), prices (USD per 1M tokens) and active flag.",
  write: false,
  inputSchema: {
    type: "object",
    additionalProperties: false,
    properties: {
      provider: { type: "string", maxLength: 100, description: "Provider id or exact name." },
      capability: { type: "string", enum: CAPS },
      active: { type: "boolean" },
      query: { type: "string", maxLength: 100, description: "model_id contains this text." },
      ...pagingProps,
    },
  },
  async handler(args, ctx) {
    const { limit, offset } = paging(args, 200, 100);
    let providerId: string | null = null;
    if (args.provider) providerId = (await findProvider(ctx, String(args.provider))).id;
    const { rows, count } = await selectWithFallback(
      ctx.supabase,
      "ai_models",
      ["id, provider_id, model_id, label, capabilities, is_active, price_in, price_out, default_temperature, default_max_tokens", "id, provider_id, model_id, label, capabilities, is_active"],
      (q) => {
        let b = q;
        if (providerId) b = b.eq("provider_id", providerId);
        if (typeof args.active === "boolean") b = b.eq("is_active", args.active);
        if (args.capability) b = b.contains("capabilities", [args.capability]);
        if (args.query) b = b.ilike("model_id", likePattern(String(args.query)));
        return b.order("model_id").range(offset, offset + limit - 1);
      }
    );
    return { data: { total: count, models: rows } };
  },
};

const sync_provider_models: McpTool = {
  name: "sync_provider_models",
  description:
    "Fetch the provider's model list (GET {base_url}/models) and compare with the registry. Default is a PREVIEW (writes nothing): new models with guessed capabilities/prices, and registered models missing at the provider. " +
    "Set apply:true to import (import_model_ids or import_all_new) and/or deactivate missing models (deactivate_missing). Routes pointing to deactivated models fall back to their fallback model.",
  write: true,
  inputSchema: {
    type: "object",
    additionalProperties: false,
    required: ["provider"],
    properties: {
      provider: { type: "string", minLength: 1, maxLength: 100, description: "Provider id or exact name." },
      apply: { type: "boolean", description: "false (default) = preview only." },
      import_model_ids: { type: "array", maxItems: 200, items: { type: "string", minLength: 1, maxLength: 200 } },
      import_all_new: { type: "boolean", description: "Import every selectable new model (max 200)." },
      deactivate_missing: { type: "boolean", description: "Deactivate registered models the provider no longer lists." },
    },
  },
  async handler(args, ctx) {
    const provider = await findProvider(ctx, String(args.provider));
    if (!provider.is_active) throw new ToolError(`Provider '${provider.name}' is inactive.`);
    const apiKey = ctx.resolveProviderKey ? ctx.resolveProviderKey(provider as { api_key_encrypted: string | null; env_key_name: string | null }) : null;
    const signal = AbortSignal.timeout(20_000);
    try {
      if (!args.apply) {
        const { preview } = await previewSync(ctx.supabase, provider, apiKey, signal);
        return {
          data: {
            applied: false,
            provider: provider.name,
            catalog_count: preview.catalogCount,
            new_models: preview.newModels.map((m) => ({ id: m.id, capabilities: m.capabilities, price_in: m.priceIn, price_out: m.priceOut, selectable: m.selectable, basis: m.basis })),
            missing_at_provider: preview.missing.map((m) => m.model_id),
            next: "Call again with apply:true and import_model_ids / import_all_new / deactivate_missing.",
          },
        };
      }
      let importIds = Array.isArray(args.import_model_ids) ? (args.import_model_ids as string[]) : [];
      if (args.import_all_new) {
        const { preview } = await previewSync(ctx.supabase, provider, apiKey, signal);
        importIds = [...new Set([...importIds, ...preview.newModels.filter((m) => m.selectable).map((m) => m.id)])];
      }
      const result = await applySync(ctx.supabase, provider, apiKey, { importIds, deactivateMissing: args.deactivate_missing === true, signal });
      return {
        data: {
          applied: result.applied,
          provider: provider.name,
          imported: result.imported,
          deactivated: result.deactivated,
          routes_affected: result.routesAffected,
          still_new: result.newModels.filter((m) => !result.imported.includes(m.id)).length,
        },
      };
    } catch (e) {
      if (e instanceof ToolError) throw e;
      throw new ToolError(`Could not read models from '${provider.name}': ${e instanceof Error ? e.message : "unknown error"}`);
    }
  },
};

const set_model_active: McpTool = {
  name: "set_model_active",
  description: "Turn a registered model on or off. A route whose main model is off uses its fallback model.",
  write: true,
  inputSchema: {
    type: "object",
    additionalProperties: false,
    required: ["model", "active"],
    properties: { model: { type: "string", minLength: 1, maxLength: 200, description: "Model row id (uuid from list_models) or model_id." }, provider: { type: "string", maxLength: 100, description: "Needed only when model_id exists under several providers." }, active: { type: "boolean" } },
  },
  async handler(args, ctx) {
    const m = await findModel(ctx, args);
    const { error } = await ctx.supabase.from("ai_models").update({ is_active: args.active }).eq("id", m.id);
    if (error) dbFail(error, "Updating model");
    return { data: { id: m.id, model_id: m.model_id, is_active: args.active } };
  },
};

const update_model: McpTool = {
  name: "update_model",
  description: "Edit a registered model: capabilities (to fix a guess), label, default temperature/max tokens, prices (USD per 1M tokens).",
  write: true,
  inputSchema: {
    type: "object",
    additionalProperties: false,
    required: ["model"],
    properties: {
      model: { type: "string", minLength: 1, maxLength: 200, description: "Model row id (uuid) or model_id." },
      provider: { type: "string", maxLength: 100 },
      capabilities: { type: "array", minItems: 1, maxItems: 6, items: { type: "string", enum: CAPS } },
      label: { type: ["string", "null"], maxLength: 120 },
      default_temperature: { type: "number", minimum: 0, maximum: 2 },
      default_max_tokens: { type: "integer", minimum: 1, maximum: 32000 },
      price_in: { type: ["number", "null"], minimum: 0 },
      price_out: { type: ["number", "null"], minimum: 0 },
    },
  },
  async handler(args, ctx) {
    const m = await findModel(ctx, args);
    const fields = pickDefined(args, ["capabilities", "label", "default_temperature", "default_max_tokens", "price_in", "price_out"]);
    if (Object.keys(fields).length === 0) throw new ToolError("Provide at least one field to change.");
    const { error } = await ctx.supabase.from("ai_models").update(fields).eq("id", m.id);
    if (error) dbFail(error, "Updating model");
    return { data: { id: m.id, model_id: m.model_id, changed_fields: Object.keys(fields) } };
  },
};

const list_feature_routes: McpTool = {
  name: "list_feature_routes",
  description:
    "List all AI features with their capability requirement, group, current main/fallback model, temperature/max tokens, and warnings (inactive/missing model). Use it to see feature keys and groups before set_feature_route.",
  write: false,
  inputSchema: { type: "object", additionalProperties: false, properties: { group: { type: "string", maxLength: 40 }, requires: { type: "string", enum: CAPS } } },
  async handler(args, { supabase }) {
    const [routesRes, modelsRes, providersRes] = await Promise.all([
      supabase.from("ai_feature_routes").select("feature_key, model_id, fallback_model_id, temperature, max_tokens"),
      supabase.from("ai_models").select("id, model_id, capabilities, is_active, provider_id"),
      supabase.from("ai_providers").select("id, name, is_active"),
    ]);
    if (routesRes.error) dbFail(routesRes.error, "Reading routes");
    if (modelsRes.error) dbFail(modelsRes.error, "Reading models");
    const providers = new Map(((providersRes.data || []) as { id: string; name: string; is_active: boolean }[]).map((p) => [p.id, p]));
    const models = ((modelsRes.data || []) as { id: string; model_id: string; capabilities: string[] | null; is_active: boolean; provider_id: string }[]).map((m) => ({
      id: m.id,
      label: `${providers.get(m.provider_id)?.name ?? "?"}/${m.model_id}`,
      capabilities: m.capabilities || [],
      available: m.is_active && (providers.get(m.provider_id)?.is_active ?? false),
    }));
    const label = new Map(models.map((m) => [m.id, m.label]));
    const routes = new Map(((routesRes.data || []) as { feature_key: string; model_id: string | null; fallback_model_id: string | null; temperature: number | null; max_tokens: number | null }[]).map((r) => [r.feature_key, r]));
    const features = AI_FEATURES.filter((f) => (!args.group || f.group === args.group) && (!args.requires || f.requires === args.requires)).map((f) => {
      const r = routes.get(f.key);
      return {
        feature_key: f.key,
        name: f.label,
        group: f.group,
        requires: f.requires,
        model: r?.model_id ? { id: r.model_id, name: label.get(r.model_id) ?? "(deleted)" } : null,
        fallback: r?.fallback_model_id ? { id: r.fallback_model_id, name: label.get(r.fallback_model_id) ?? "(deleted)" } : null,
        temperature: r?.temperature ?? null,
        max_tokens: r?.max_tokens ?? null,
        warnings: routeWarnings(f, r ? { modelId: r.model_id, fallbackModelId: r.fallback_model_id } : undefined, models),
      };
    });
    return { data: { groups: [...new Set(AI_FEATURES.map((f) => f.group))], eligible_hint: "A model fits a feature when it is active and has the capability in 'requires'.", features } };
  },
};

const set_feature_route: McpTool = {
  name: "set_feature_route",
  description:
    "Set the main (and optional fallback) model for one feature, several features, a whole group, or every feature needing a capability (bulk). " +
    "Give exactly one scope: feature_key | feature_keys | group | requires. Features the model cannot serve (missing capability, same main/fallback) are skipped and reported. " +
    "model/fallback_model accept a model row id (uuid) or a model_id (add 'provider' when ambiguous). Pass model:null to clear the main model (feature falls back to the default).",
  write: true,
  inputSchema: {
    type: "object",
    additionalProperties: false,
    required: ["model"],
    properties: {
      feature_key: { type: "string", maxLength: 80 },
      feature_keys: { type: "array", minItems: 1, maxItems: 60, items: { type: "string", maxLength: 80 } },
      group: { type: "string", maxLength: 40, description: "Feature group, see list_feature_routes." },
      requires: { type: "string", enum: CAPS, description: "All features needing this capability, e.g. 'text'." },
      model: { type: ["string", "null"], maxLength: 200, description: "Main model: row id or model_id; null clears." },
      provider: { type: "string", maxLength: 100, description: "Provider of 'model'/'fallback_model' when the model_id is ambiguous." },
      fallback_model: { type: ["string", "null"], maxLength: 200, description: "Fallback model; null clears." },
      temperature: { type: ["number", "null"], minimum: 0, maximum: 2 },
      max_tokens: { type: ["integer", "null"], minimum: 1, maximum: 32000 },
    },
  },
  async handler(args, ctx) {
    const scopes = ["feature_key", "feature_keys", "group", "requires"].filter((k) => args[k] !== undefined);
    if (scopes.length !== 1) throw new ToolError("Give exactly one scope: feature_key, feature_keys, group or requires.");
    const keys = args.feature_key ? [String(args.feature_key)] : (args.feature_keys as string[] | undefined);
    if (keys) {
      try {
        for (const k of keys) requireFeature(k);
      } catch (e) {
        throw new ToolError(e instanceof Error ? e.message : "Unknown feature.");
      }
    }
    let features;
    try {
      features = featuresForScope({ keys, group: args.group as string | undefined, requires: args.requires as AICapability | undefined });
    } catch (e) {
      throw new ToolError(e instanceof Error ? e.message : "Invalid scope.");
    }
    if (features.length === 0) throw new ToolError("No feature matches that scope. Use list_feature_routes for keys and groups.");
    const primary = args.model === null ? null : await findModel(ctx, { model: args.model, provider: args.provider });
    const fallback = args.fallback_model ? await findModel(ctx, { model: args.fallback_model, provider: args.provider }) : null;
    try {
      const result = await applyRoutes(ctx.supabase, features, {
        modelId: primary?.id ?? null,
        fallbackModelId: fallback?.id ?? null,
        temperature: args.temperature as number | null | undefined,
        maxTokens: args.max_tokens as number | null | undefined,
      });
      if (result.updated.length === 0) {
        // Tidak ada yang tersimpan: jadikan galat agar AI klien tidak mengira berhasil.
        throw new ToolError(`No route was changed. ${result.skipped.slice(0, 3).map((x) => `${x.feature_key}: ${x.reason}`).join(" | ")}`);
      }
      return { data: { matched: features.length, updated: result.updated, skipped: result.skipped } };
    } catch (e) {
      if (e instanceof ToolError) throw e;
      throw new ToolError(`Could not save routes: ${e instanceof Error ? e.message : "unknown error"}`);
    }
  },
};

const ai_usage_summary: McpTool = {
  name: "ai_usage_summary",
  description: "Summarize AI usage from ai_usage_logs between two dates, grouped by feature, model or day: calls, errors, fallbacks, tokens, average latency. Reads at most 20,000 rows.",
  write: false,
  inputSchema: {
    type: "object",
    additionalProperties: false,
    properties: {
      from: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$", description: "YYYY-MM-DD (default: 7 days ago)." },
      to: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$", description: "YYYY-MM-DD inclusive (default: today)." },
      group_by: { type: "string", enum: ["feature", "model", "day"] },
    },
  },
  async handler(args, { supabase }) {
    const to = args.to ? new Date(`${args.to}T23:59:59.999Z`) : new Date();
    const from = args.from ? new Date(`${args.from}T00:00:00Z`) : new Date(to.getTime() - 7 * 86_400_000);
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) throw new ToolError("Invalid date range.");
    const groupBy = String(args.group_by || "feature");
    const { data, error } = await supabase
      .from("ai_usage_logs")
      .select("feature_key, model_id, status, tokens_in, tokens_out, latency_ms, used_fallback, created_at")
      .gte("created_at", from.toISOString())
      .lte("created_at", to.toISOString())
      .neq("status", "requested")
      .limit(20_000);
    if (error) dbFail(error, "Reading usage logs");
    type Row = { feature_key: string | null; model_id: string | null; status: string; tokens_in: number | null; tokens_out: number | null; latency_ms: number | null; used_fallback: boolean | null; created_at: string };
    const groups = new Map<string, { calls: number; errors: number; fallbacks: number; tokens_in: number; tokens_out: number; latency_sum: number; latency_n: number }>();
    for (const r of (data || []) as Row[]) {
      const key = groupBy === "model" ? r.model_id || "(unknown)" : groupBy === "day" ? r.created_at.slice(0, 10) : r.feature_key || "(unknown)";
      const g = groups.get(key) || { calls: 0, errors: 0, fallbacks: 0, tokens_in: 0, tokens_out: 0, latency_sum: 0, latency_n: 0 };
      g.calls++;
      if (r.status === "error") g.errors++;
      if (r.used_fallback) g.fallbacks++;
      g.tokens_in += r.tokens_in || 0;
      g.tokens_out += r.tokens_out || 0;
      if (r.latency_ms !== null) {
        g.latency_sum += r.latency_ms;
        g.latency_n++;
      }
      groups.set(key, g);
    }
    const rows = [...groups.entries()]
      .map(([key, g]) => ({ [groupBy]: key, calls: g.calls, errors: g.errors, fallbacks: g.fallbacks, tokens_in: g.tokens_in, tokens_out: g.tokens_out, avg_latency_ms: g.latency_n ? Math.round(g.latency_sum / g.latency_n) : null }))
      .sort((a, b) => (groupBy === "day" ? String(a.day).localeCompare(String(b.day)) : b.calls - a.calls));
    return { data: { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10), group_by: groupBy, truncated: (data || []).length >= 20_000, rows } };
  },
};

export const aiTools: McpTool[] = [list_providers, list_models, sync_provider_models, set_model_active, update_model, list_feature_routes, set_feature_route, ai_usage_summary];
