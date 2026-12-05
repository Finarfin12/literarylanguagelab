// Uji penyedia AI tanpa hardcode (spek docs/v6/13, P1–P6, O1): preset, kemampuan otomatis, routing, resolve vision, OAuth PKCE OpenRouter.
//   node --no-warnings tests/ai-providers.test.mts <path-repo>
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { setup } from "./helpers/setup.mts";

const { repo, load } = await setup(process.argv[2]);
const presets = await load("lib/ai/presets.ts");
const caps = await load("lib/ai/capabilities.ts");
const rules = await load("lib/ai/routing-rules.ts");
const features = await load("lib/ai/features.ts");
const oauth = await load("lib/ai/openrouter-oauth.ts");

let passed = 0;
async function test(name: string, fn: () => void | Promise<void>) {
  await fn();
  passed++;
  console.log(`ok - ${name}`);
}

// ---- P1 preset
await test("P1 preset: semua penyedia yang diminta ada dengan URL https (lokal: http) dan tanpa duplikat", () => {
  const keys = presets.PROVIDER_PRESETS.map((p: { key: string }) => p.key);
  for (const k of ["openai", "anthropic", "gemini", "openrouter", "groq", "mistral", "deepseek", "together", "ollama", "lmstudio", "custom"]) assert.ok(keys.includes(k), k);
  assert.equal(new Set(keys).size, keys.length);
  for (const p of presets.PROVIDER_PRESETS) {
    if (p.key === "custom") continue;
    assert.match(p.baseUrl, p.local ? /^http:\/\/localhost:\d+\/v1$/ : /^https:\/\//, p.key);
    assert.match(p.docs, /^https:\/\//, `${p.key}: tautan dokumentasi resmi`);
  }
  assert.equal(presets.findPreset("openrouter").baseUrl, "https://openrouter.ai/api/v1");
  assert.equal(presets.findPreset("gemini").baseUrl, "https://generativelanguage.googleapis.com/v1beta/openai/");
  assert.equal(presets.findPreset("ollama").local, true);
  assert.equal(presets.presetForUrl("https://api.groq.com/openai/v1/").key, "groq");
  assert.equal(presets.presetForUrl("https://tidak.dikenal/v1"), undefined);
});
await test("P1/O2: hanya OpenRouter yang menawarkan OAuth", () => {
  const oa = presets.PROVIDER_PRESETS.filter((p: { oauth?: boolean }) => p.oauth).map((p: { key: string }) => p.key);
  assert.deepEqual(oa, ["openrouter"]);
});

// ---- P3 kemampuan otomatis
const OPENROUTER_REAL_SAMPLE = {
  id: "stealth/tinsel-alpha", name: "Tinsel Alpha", context_length: 1048576,
  architecture: { modality: "text+image+file+audio+video->text", input_modalities: ["text", "image", "video", "file", "audio"], output_modalities: ["text"] },
  pricing: { prompt: "0", completion: "0" },
  supported_parameters: ["include_reasoning", "max_tokens", "reasoning", "response_format", "temperature", "tool_choice", "tools", "top_p"],
};
await test("P3 OpenRouter (bentuk asli dari /api/v1/models): vision dari input_modalities, tools dari supported_parameters, harga per token -> per 1 juta", () => {
  const m = caps.parseCatalogEntry(OPENROUTER_REAL_SAMPLE, "openrouter.ai");
  assert.deepEqual(m.capabilities, ["text", "vision", "tools"]);
  assert.equal(m.basis, "metadata");
  assert.deepEqual([m.priceIn, m.priceOut], [0, 0]);
  const priced = caps.parseCatalogEntry({ id: "acme/chat-1", architecture: { input_modalities: ["text"], output_modalities: ["text"] }, pricing: { prompt: "0.0000025", completion: "0.00001" }, supported_parameters: [] }, "openrouter.ai");
  assert.deepEqual(priced.capabilities, ["text"]);
  assert.deepEqual([priced.priceIn, priced.priceOut], [2.5, 10]);
  const image = caps.parseCatalogEntry({ id: "acme/paint", architecture: { input_modalities: ["text"], output_modalities: ["image"] } }, "openrouter.ai");
  assert.equal(image.selectable, false);
  assert.deepEqual(image.capabilities, []);
});
await test("P3 Mistral (capabilities boolean) dan Together (type + harga per 1M)", () => {
  const mi = caps.parseCatalogEntry({ id: "pixtral-large-latest", capabilities: { completion_chat: true, function_calling: true, vision: true } }, "api.mistral.ai");
  assert.deepEqual(mi.capabilities, ["text", "vision", "tools"]);
  const tg = caps.parseCatalogEntry({ id: "meta-llama/Llama-3.3-70B-Instruct-Turbo", type: "chat", display_name: "Llama 3.3 70B", pricing: { input: 0.88, output: 0.88 } }, "api.together.ai");
  assert.deepEqual(tg.capabilities, ["text"]);
  assert.equal(tg.label, "Llama 3.3 70B");
  assert.equal(tg.priceIn, 0.88);
  assert.deepEqual(caps.parseCatalogEntry({ id: "BAAI/bge-base-en-v1.5", type: "embedding" }, "api.together.ai").capabilities, ["embedding"]);
  assert.equal(caps.parseCatalogEntry({ id: "black-forest-labs/FLUX.1-schnell", type: "image" }, "api.together.ai").selectable, false);
});
await test("P3 tebakan nama (tanpa metadata): vision/whisper/tts/embedding, sisanya teks", () => {
  const g = (id: string) => caps.guessCapabilitiesFromName(id).capabilities;
  assert.deepEqual(g("whisper-large-v3-turbo"), ["stt"]);
  assert.deepEqual(g("text-embedding-3-small"), ["embedding"]);
  assert.deepEqual(g("tts-1-hd"), ["tts"]);
  assert.deepEqual(g("playai-tts"), ["tts"]);
  assert.deepEqual(g("llama-3.2-11b-vision-preview"), ["text", "vision"]);
  assert.deepEqual(g("qwen2.5-vl-72b-instruct"), ["text", "vision"]);
  assert.deepEqual(g("gpt-4o-mini"), ["text", "vision"]);
  assert.deepEqual(g("openai/gpt-oss-120b"), ["text"]);
  assert.deepEqual(g("deepseek-chat"), ["text"]);
  assert.deepEqual(g("llama3.1:8b"), ["text"]);
  assert.equal(caps.guessCapabilitiesFromName("dall-e-3").selectable, false);
});
await test("katalog: {data:[…]} atau array, id Gemini 'models/' dibersihkan, duplikat dibuang, urut", () => {
  const out = caps.parseModelCatalog({ data: [{ id: "models/gemini-2.0-flash" }, { id: "models/gemini-2.0-flash" }, { id: "models/aaa" }, { nope: 1 }, "x"] }, "generativelanguage.googleapis.com");
  assert.deepEqual(out.map((m: { id: string }) => m.id), ["aaa", "gemini-2.0-flash"]);
  assert.equal(caps.parseModelCatalog([{ id: "b" }, { id: "a" }]).length, 2);
  assert.deepEqual(caps.parseModelCatalog({ error: "x" }), []);
  assert.deepEqual(caps.capabilitiesForStorage({ capabilities: [] } as never), ["text"]);
});

// ---- P4 routing
const models = [
  { id: "t1", capabilities: ["text", "tools"], available: true },
  { id: "v1", capabilities: ["text", "vision"], available: true },
  { id: "off", capabilities: ["text", "vision"], available: false },
];
await test("P4 routing: dropdown hanya model aktif dengan kemampuan yang dibutuhkan", () => {
  assert.deepEqual(rules.eligibleModels({ requires: "vision" }, models).map((m: { id: string }) => m.id), ["v1"]);
  assert.deepEqual(rules.eligibleModels({ requires: "text" }, models).map((m: { id: string }) => m.id), ["t1", "v1"]);
});
await test("P4 aksi massal: cakupan per grup / kemampuan / kunci; cakupan kosong ditolak", () => {
  const text = rules.featuresForScope({ requires: "text" });
  assert.ok(text.length > 40 && text.every((f: { requires: string }) => f.requires === "text"));
  assert.deepEqual(rules.featuresForScope({ requires: "vision" }).map((f: { key: string }) => f.key), ["ocr"]);
  assert.equal(rules.featuresForScope({ group: "Translation" }).length, 7);
  assert.deepEqual(rules.featuresForScope({ keys: ["lookup", "ocr"] }).map((f: { key: string }) => f.key).sort(), ["lookup", "ocr"]);
  assert.throws(() => rules.featuresForScope({}));
  assert.equal(rules.featuresForScope({ keys: ["tidak-ada"] }).length, 0);
});
await test("P4 validasi rute: kemampuan kurang, nonaktif, cadangan sama dengan utama", () => {
  const f = { requires: "vision", label: "OCR" };
  const t1 = { id: "t1", model_id: "text-only", capabilities: ["text"], is_active: true };
  const v1 = { id: "v1", model_id: "vis", capabilities: ["text", "vision"], is_active: true };
  assert.match(rules.validateRouteModels(f, t1, null), /vision/);
  assert.equal(rules.validateRouteModels(f, v1, null), null);
  assert.match(rules.validateRouteModels(f, v1, v1), /berbeda/);
  assert.match(rules.validateRouteModels(f, { ...v1, is_active: false }, null), /nonaktif/);
  assert.equal(rules.validateRouteModels({ requires: "text", label: "x" }, null, null), null);
});
await test("P2 rute ke model hilang: peringatan + model cadangan naik jadi utama", () => {
  const w = rules.routeWarnings({ requires: "text", label: "Lookup" }, { modelId: "off", fallbackModelId: "t1" }, models);
  assert.match(w.join(" "), /nonaktif atau hilang/);
  assert.match(w.join(" "), /model cadangan/);
  assert.deepEqual(rules.routeWarnings({ requires: "text", label: "x" }, { modelId: "t1", fallbackModelId: null }, models), []);
  assert.deepEqual(rules.routeWarnings({ requires: "text", label: "x" }, undefined, models), []);
  assert.match(rules.routeWarnings({ requires: "text", label: "x" }, { modelId: "ghost", fallbackModelId: null }, models)[0], /dihapus/);
  assert.deepEqual(rules.pickRouteTargets(undefined, "FB"), { primary: "FB" });
  assert.deepEqual(rules.pickRouteTargets("P", "FB"), { primary: "P", fallback: "FB" });
  assert.equal(rules.pickRouteTargets(undefined, undefined), null);
});

// ---- P5 hapus hardcode
await test("P5: tidak ada nama model di lib/ai/resolve.ts; vision memakai model vision aktif pertama", () => {
  const src = fs.readFileSync(path.join(repo, "lib/ai/resolve.ts"), "utf8");
  assert.ok(!/GROQ_VISION_MODEL/.test(src), "konstanta GROQ_VISION_MODEL harus hilang");
  assert.ok(!/qwen\/qwen|llama-4|gpt-oss|gemini|claude/i.test(src.replace(/\/\/.*$/gm, "")), "tidak ada nama model di kode resolve");
  assert.equal(rules.firstVisionModel(models).id, "v1");
  assert.equal(rules.firstVisionModel([models[0], models[2]]), undefined);
  assert.match(rules.NO_VISION_MODEL_MESSAGE, /vision/);
});
await test("P5: resolveFeature('ocr') tanpa registry/model vision -> galat jelas, bukan model tertanam", async () => {
  const savedUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const savedKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  try {
    const resolve = await load("lib/ai/resolve.ts");
    await assert.rejects(() => resolve.resolveFeature("ocr"), /vision/);
    const text = await resolve.resolveFeature("lookup");
    assert.equal(text.source, "legacy");
    assert.ok(!text.primary.capabilities.includes("vision"));
  } finally {
    if (savedUrl) process.env.NEXT_PUBLIC_SUPABASE_URL = savedUrl;
    if (savedKey) process.env.SUPABASE_SERVICE_ROLE_KEY = savedKey;
  }
});

// ---- O1 OAuth PKCE (alur dicek dari dokumentasi resmi OpenRouter)
await test("O1 PKCE: vektor uji RFC 7636 (S256) dan panjang code_verifier", () => {
  assert.equal(oauth.codeChallengeFor("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"), "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
  const v = oauth.createCodeVerifier();
  assert.ok(v.length >= 43 && v.length <= 128 && /^[A-Za-z0-9_-]+$/.test(v));
  assert.notEqual(v, oauth.createCodeVerifier());
});
await test("O1 URL otorisasi: https://openrouter.ai/auth + callback_url + code_challenge + method S256", () => {
  const u = new URL(oauth.buildAuthorizationUrl("https://app.example/admin/providers/oauth/openrouter", "verifier-123456789012345678901234567890123"));
  assert.equal(`${u.origin}${u.pathname}`, "https://openrouter.ai/auth");
  assert.equal(u.searchParams.get("callback_url"), "https://app.example/admin/providers/oauth/openrouter");
  assert.equal(u.searchParams.get("code_challenge_method"), "S256");
  assert.equal(u.searchParams.get("code_challenge"), oauth.codeChallengeFor("verifier-123456789012345678901234567890123"));
});
await test("O1 tukar kode: POST ke /api/v1/auth/keys dengan code, code_verifier, S256; mengembalikan key", async () => {
  let seen: { url: string; body: Record<string, string>; method: string } | null = null;
  const fake = (async (url: string, init: { method: string; body: string }) => {
    seen = { url, method: init.method, body: JSON.parse(init.body) };
    return new Response(JSON.stringify({ key: "sk-or-v1-abcdef123456" }), { status: 200 });
  }) as unknown as typeof fetch;
  const key = await oauth.exchangeCodeForKey("AUTHCODE123", "VERIFIER", fake);
  assert.equal(key, "sk-or-v1-abcdef123456");
  assert.equal(seen!.url, "https://openrouter.ai/api/v1/auth/keys");
  assert.equal(seen!.method, "POST");
  assert.deepEqual(seen!.body, { code: "AUTHCODE123", code_verifier: "VERIFIER", code_challenge_method: "S256" });
});
await test("O1 galat: 403/400, tanpa key, bukan JSON, jaringan putus, kode tidak valid — pesan jelas tanpa membocorkan kunci", async () => {
  const resp = (status: number, body: unknown) => (async () => new Response(typeof body === "string" ? body : JSON.stringify(body), { status })) as unknown as typeof fetch;
  await assert.rejects(() => oauth.exchangeCodeForKey("CODE1234", "v", resp(403, { error: "x" })), /kedaluwarsa|tidak valid/);
  await assert.rejects(() => oauth.exchangeCodeForKey("CODE1234", "v", resp(400, {})), /ditolak/);
  await assert.rejects(() => oauth.exchangeCodeForKey("CODE1234", "v", resp(200, {})), /tidak mengembalikan API key/);
  await assert.rejects(() => oauth.exchangeCodeForKey("CODE1234", "v", resp(200, "<html>")), /bukan JSON/);
  await assert.rejects(() => oauth.exchangeCodeForKey("CODE1234", "v", (async () => { throw new Error("ECONNRESET secret"); }) as unknown as typeof fetch), (e: Error) => /Tidak bisa menghubungi/.test(e.message) && !/secret/.test(e.message));
  await assert.rejects(() => oauth.exchangeCodeForKey("a b;", "v", resp(200, { key: "k" })), /tidak valid/);
});
await test("O1 route: cookie PKCE httpOnly/lax/10 menit, kunci tidak dicatat; embedding ada di AICapability", () => {
  const route = fs.readFileSync(path.join(repo, "app/(dashboard)/admin/providers/oauth/openrouter/route.ts"), "utf8");
  assert.match(route, /httpOnly: true/);
  assert.match(route, /sameSite: "lax"/);
  assert.match(route, /assertAdmin\(\)/);
  assert.ok(!/console\.(log|info|error)/.test(route), "route OAuth tidak boleh mencatat apa pun (ada kunci di dalamnya)");
  assert.equal(oauth.PKCE_MAX_AGE_SECONDS, 600);
  assert.ok(features.AI_FEATURES.length > 40);
});

console.log(`\n${passed} uji lulus`);
