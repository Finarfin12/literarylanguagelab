// lib/ai/capabilities.ts
// Menebak kemampuan + harga model dari daftar `GET {base_url}/models` milik provider.
// Urutan: (1) metadata provider bila ada (OpenRouter, Mistral, Together), (2) tebakan dari nama model.
// Hasilnya hanya nilai awal; admin bisa mengubahnya di tab Model atau lewat alat MCP `update_model`.

import type { AICapability } from "./features";

export interface CatalogModel {
  id: string;
  label: string | null;
  capabilities: AICapability[];
  /** USD per 1 juta token. */
  priceIn: number | null;
  priceOut: number | null;
  /** Dari mana kemampuan ditentukan. */
  basis: "metadata" | "nama";
  /** false untuk model yang tidak bisa dipakai fitur LLM mana pun (mis. pembuat gambar). */
  selectable: boolean;
}

const VISION_NAME = /(vision|[-_/]vl[-_.\d]|vl$|llava|pixtral|gpt-4o|gpt-4\.1|gpt-5|gemini|claude-(3|4|5|opus|sonnet|haiku|fable|mythos)|llama-4|gemma-3|omni|multimodal|scout|maverick|molmo|minicpm-v)/;
const STT_NAME = /(whisper|transcri|speech-to-text|[-_/]stt|asr[-_]|parakeet|voxtral)/;
const TTS_NAME = /(^|[-_/.])tts([-_/.]|$)|text-to-speech|playai|orpheus|kokoro|speech-synth|audio\.speech/;
const EMBED_NAME = /(embed|[-_/]bge[-_]|e5-|gte-|nomic-embed|rerank|text-embedding)/;
const IMAGE_OUT_NAME = /(dall-e|gpt-image|imagen|stable-diffusion|sdxl|flux|midjourney|[-_/]image-gen)/;

function dedupe(list: AICapability[]): AICapability[] {
  return [...new Set(list)];
}

/** Tebakan murni dari nama model. */
export function guessCapabilitiesFromName(modelId: string): { capabilities: AICapability[]; selectable: boolean } {
  const id = modelId.toLowerCase();
  if (IMAGE_OUT_NAME.test(id) && !/vision|chat/.test(id)) return { capabilities: [], selectable: false };
  if (EMBED_NAME.test(id)) return { capabilities: ["embedding"], selectable: true };
  if (STT_NAME.test(id) && !/chat|instruct/.test(id)) return { capabilities: ["stt"], selectable: true };
  if (TTS_NAME.test(id)) return { capabilities: ["tts"], selectable: true };
  const caps: AICapability[] = ["text"];
  if (VISION_NAME.test(id)) caps.push("vision");
  return { capabilities: caps, selectable: true };
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}
function asStringList(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}
function numberOrNull(v: unknown): number | null {
  const n = typeof v === "string" ? Number(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) && n >= 0 ? n : null;
}
const round4 = (n: number) => Math.round(n * 10000) / 10000;

/** Satu entri `data[]` dari /models -> model katalog. Kolom yang tidak dikenal diabaikan. */
export function parseCatalogEntry(raw: unknown, host = ""): CatalogModel | null {
  const e = asRecord(raw);
  if (!e || typeof e.id !== "string" || !e.id.trim()) return null;
  let id = e.id.trim();
  // Gemini mengembalikan "models/gemini-..." tetapi chat/completions memakai nama tanpa awalan.
  if (host.includes("generativelanguage.googleapis.com")) id = id.replace(/^models\//, "");

  const label = typeof e.name === "string" && e.name !== id ? e.name : typeof e.display_name === "string" ? e.display_name : null;
  const named = guessCapabilitiesFromName(id);
  let capabilities: AICapability[] = named.capabilities;
  let selectable = named.selectable;
  let basis: CatalogModel["basis"] = "nama";
  let priceIn: number | null = null;
  let priceOut: number | null = null;

  // OpenRouter: architecture.input_modalities / output_modalities + supported_parameters, pricing per TOKEN (string).
  const arch = asRecord(e.architecture);
  if (arch && Array.isArray(arch.input_modalities)) {
    const input = asStringList(arch.input_modalities);
    const output = asStringList(arch.output_modalities);
    const params = asStringList(e.supported_parameters);
    basis = "metadata";
    if (output.length > 0 && !output.includes("text")) {
      selectable = output.includes("audio") || output.includes("embeddings");
      capabilities = output.includes("audio") ? ["tts"] : output.includes("embeddings") ? ["embedding"] : [];
    } else {
      capabilities = ["text"];
      if (input.includes("image")) capabilities.push("vision");
      if (params.includes("tools")) capabilities.push("tools");
      selectable = true;
    }
  }
  const pricing = asRecord(e.pricing);
  if (pricing && (pricing.prompt !== undefined || pricing.completion !== undefined)) {
    const p = numberOrNull(pricing.prompt);
    const c = numberOrNull(pricing.completion);
    priceIn = p === null ? null : round4(p * 1_000_000);
    priceOut = c === null ? null : round4(c * 1_000_000);
  } else if (pricing && (pricing.input !== undefined || pricing.output !== undefined)) {
    // Together AI: harga per 1 juta token langsung.
    priceIn = numberOrNull(pricing.input);
    priceOut = numberOrNull(pricing.output);
  }

  // Mistral: objek `capabilities` bertanda boolean.
  const mc = asRecord(e.capabilities);
  if (mc && ("completion_chat" in mc || "vision" in mc || "function_calling" in mc)) {
    basis = "metadata";
    capabilities = mc.completion_chat === false ? [] : ["text"];
    if (mc.vision === true) capabilities.push("vision");
    if (mc.function_calling === true) capabilities.push("tools");
    if (capabilities.length === 0) capabilities = named.capabilities;
  }

  // Together AI: field `type` (chat | embedding | image | audio | transcribe | moderation | rerank | language | code).
  if (typeof e.type === "string" && !arch && !mc) {
    const t = e.type.toLowerCase();
    basis = "metadata";
    if (t === "embedding" || t === "rerank") capabilities = ["embedding"];
    else if (t === "transcribe") capabilities = ["stt"];
    else if (t === "audio") capabilities = ["tts"];
    else if (t === "image" || t === "video") {
      capabilities = [];
      selectable = false;
    } else if (t === "chat" || t === "language" || t === "code" || t === "moderation") {
      capabilities = named.capabilities.includes("vision") ? ["text", "vision"] : ["text"];
    }
  }

  return { id, label, capabilities: dedupe(capabilities), priceIn, priceOut, basis, selectable };
}

/** Isi JSON `/models` ({data:[...]} atau array langsung) -> daftar katalog, urut menurut id, tanpa duplikat. */
export function parseModelCatalog(json: unknown, host = ""): CatalogModel[] {
  const rec = asRecord(json);
  const list: unknown[] = Array.isArray(json) ? json : Array.isArray(rec?.data) ? (rec!.data as unknown[]) : [];
  const seen = new Set<string>();
  const out: CatalogModel[] = [];
  for (const raw of list) {
    const m = parseCatalogEntry(raw, host);
    if (!m || seen.has(m.id)) continue;
    seen.add(m.id);
    out.push(m);
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

/** Kemampuan yang disimpan ke DB: model tanpa kemampuan dikenali tetap diberi "text" agar bisa diedit. */
export function capabilitiesForStorage(m: CatalogModel): AICapability[] {
  return m.capabilities.length > 0 ? m.capabilities : ["text"];
}
