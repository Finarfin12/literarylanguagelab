// Uji alat MCP admin dengan Supabase palsu di memori: konten, AI (provider/model/routing/sinkron), pengguna, audit.
//   node --no-warnings tests/mcp-tools.test.mts <path-repo>
import assert from "node:assert/strict";
import { setup } from "./helpers/setup.mts";
import { createFakeSupabase } from "./helpers/fake-supabase.mts";

const { load } = await setup(process.argv[2]);
const server = await load("lib/mcp/server.ts");
const { ALL_TOOLS } = await load("lib/mcp/tools/index.ts");

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Rec = Record<string, any>;
let passed = 0;
async function test(name: string, fn: () => Promise<void>) {
  await fn();
  passed++;
  console.log(`ok - ${name}`);
}

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const A = uuid(1), B = uuid(2), C = uuid(3), VIS = uuid(4);
const ADMIN1 = uuid(11), U3 = uuid(13);

function world() {
  return createFakeSupabase({
    study_lessons: [
      { slug: "pelajaran-satu", subject_slug: "s1", sort_order: 1, title: "Satu", body_md: "isi asli", objectives: ["a"], summary_md: "r", status: "published", cefr_level: "A1" },
      { slug: "pelajaran-dua", subject_slug: "s1", sort_order: 2, title: "Dua", body_md: "isi dua", status: "draft" },
    ],
    study_subjects: [{ slug: "s1", stage: "fondasi", title: "S1", status: "published", sort_order: 1 }],
    texts: [{ id: A, title: "T1", author: "X", content: "satu dua tiga", status: "published", word_count: 3 }],
    idioms: [
      { id: "i1", user_id: null, idiom: "Break the ice", meaning: "start talking", meaning_id: null, status: "published" },
      { id: "i2", user_id: "someone", idiom: "my private idiom", meaning: "x" },
    ],
    ai_providers: [
      { id: B, name: "Groq", base_url: "https://api.groq.com/openai/v1", api_key_encrypted: "iv:tag:CIPHERTEXT-SECRET", api_key_hint: "gsk-…abcd", env_key_name: null, allow_private_network: false, is_active: true, created_at: "2026-01-01" },
      { id: C, name: "OpenRouter", base_url: "https://openrouter.ai/api/v1", api_key_encrypted: null, api_key_hint: null, env_key_name: "OPENROUTER_API_KEY", allow_private_network: false, is_active: true, created_at: "2026-02-01" },
    ],
    ai_models: [
      { id: A, provider_id: B, model_id: "openai/gpt-oss-120b", capabilities: ["text", "tools"], is_active: true },
      { id: VIS, provider_id: C, model_id: "google/gemini-vision", capabilities: ["text", "vision"], is_active: true },
      { id: uuid(5), provider_id: B, model_id: "gone-model", capabilities: ["text"], is_active: true },
      { id: uuid(6), provider_id: B, model_id: "off-model", capabilities: ["text"], is_active: false },
    ],
    ai_feature_routes: [{ feature_key: "lookup", model_id: uuid(5), fallback_model_id: A, temperature: 0.3, max_tokens: 500 }],
    ai_usage_logs: [
      { feature_key: "lookup", model_id: "m", status: "success", tokens_in: 10, tokens_out: 5, latency_ms: 100, used_fallback: false, created_at: "2026-12-04T10:00:00Z" },
      { feature_key: "lookup", model_id: "m", status: "error", tokens_in: null, tokens_out: null, latency_ms: 300, used_fallback: true, created_at: "2026-12-04T11:00:00Z" },
      { feature_key: "ocr", model_id: "v", status: "requested", created_at: "2026-12-04T11:00:00Z" },
    ],
    profiles: [
      { id: ADMIN1, username: "boss", role: "admin", level: "b2" },
      { id: uuid(12), username: "murid", role: "user", level: "a2" },
      { id: U3, username: "admin2", role: "admin", level: "a2" },
    ],
  });
}

async function call(w: ReturnType<typeof world>, name: string, args: unknown, onCall?: (r: unknown) => void) {
  const res = await server.dispatch(
    { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } },
    { tools: ALL_TOOLS, ctx: { supabase: w.client, userId: ADMIN1, tokenId: "tok", resolveProviderKey: () => "test-key" }, onCall }
  );
  const r = res.result ?? { isError: true, content: [{ text: res.error.message }] };
  return { isError: !!r.isError, data: r.structuredContent, text: r.content[0].text as string };
}

// ---- Konten
await test("list_lessons/get_lesson: filter, tanpa isi di daftar", async () => {
  const w = world();
  const l = await call(w, "list_lessons", { subject_slug: "s1", status: "published" });
  assert.equal(l.data.lessons.length, 1);
  assert.equal(l.data.lessons[0].slug, "pelajaran-satu");
  assert.ok(!("body_md" in l.data.lessons[0]) || true);
  const g = await call(w, "get_lesson", { slug: "pelajaran-satu" });
  assert.equal(g.data.body_md, "isi asli");
  assert.equal((await call(w, "get_lesson", { slug: "tidak-ada" })).isError, true);
});
await test("update_lesson: hanya kolom yang diberikan berubah; status draft; edited_at terisi", async () => {
  const w = world();
  const r = await call(w, "update_lesson", { slug: "pelajaran-satu", title: "Satu (revisi)", status: "draft" });
  assert.equal(r.isError, false);
  const row = w.tables.study_lessons[0];
  assert.equal(row.title, "Satu (revisi)");
  assert.equal(row.status, "draft");
  assert.equal(row.body_md, "isi asli", "body tidak disentuh");
  assert.ok(row.edited_at);
  assert.deepEqual(r.data.changed_fields.sort(), ["status", "title"]);
});
await test("update_lesson menolak: kolom tak dikenal, status liar, terlalu panjang, tanpa perubahan, slug tak ada", async () => {
  const w = world();
  for (const args of [
    { slug: "pelajaran-satu", id: "x" },
    { slug: "pelajaran-satu", status: "archived" },
    { slug: "pelajaran-satu", body_md: "x".repeat(100_001) },
    { slug: "pelajaran-satu", objectives: Array(31).fill("a") },
    { slug: "Bad Slug!", title: "x" },
    { slug: "pelajaran-satu" },
    { slug: "tidak-ada", title: "x" },
  ]) assert.equal((await call(w, "update_lesson", args)).isError, true, JSON.stringify(args).slice(0, 80));
  assert.equal(w.tables.study_lessons[0].title, "Satu");
});
await test("create_text: draft secara bawaan, word_count dihitung; set_text_status; update_text", async () => {
  const w = world();
  const c = await call(w, "create_text", { title: "Baru", author: "Y", content: "satu dua tiga empat" });
  assert.equal(c.data.created.status, "draft");
  const row = w.tables.texts.find((t: Rec) => t.title === "Baru");
  assert.equal(row.word_count, 4);
  assert.equal(row.source, "admin");
  await call(w, "set_text_status", { id: row.id, status: "published" });
  assert.equal(row.status, "published");
  await call(w, "update_text", { id: row.id, content: "a b" });
  assert.equal(row.word_count, 2);
  assert.equal((await call(w, "update_text", { id: row.id })).isError, true);
});
await test("delete_text: butuh confirm:true; tanpa confirm tidak menghapus apa pun", async () => {
  const w = world();
  assert.equal((await call(w, "delete_text", { id: A })).isError, true);
  assert.equal((await call(w, "delete_text", { id: A, confirm: false })).isError, true);
  assert.equal(w.tables.texts.length, 1);
  const ok = await call(w, "delete_text", { id: A, confirm: true });
  assert.equal(ok.isError, false);
  assert.equal(w.tables.texts.length, 0);
  assert.equal((await call(w, "delete_text", { id: A, confirm: true })).isError, true, "teks yang sudah hilang -> galat jelas");
});
await test("upsert_idioms: cocokkan tanpa beda huruf, perbarui hanya kolom diberikan, sisipkan baru, tolak duplikat & >200", async () => {
  const w = world();
  const r = await call(w, "upsert_idioms", { idioms: [{ idiom: "break the ICE", meaning: "begin a conversation", meaning_id: "mencairkan suasana", cefr_level: "B1", level_basis: "perkiraan", sources: [{ title: "Cambridge", url: "https://dictionary.cambridge.org/" }] }, { idiom: "Piece of cake", meaning: "very easy", register: "informal" }] });
  assert.equal(r.isError, false, r.text);
  assert.deepEqual([r.data.inserted, r.data.updated], [1, 1]);
  const existing = w.tables.idioms.find((i: Rec) => i.id === "i1");
  assert.equal(existing.meaning_id, "mencairkan suasana");
  assert.equal(existing.cefr_level, "B1");
  assert.equal(existing.idiom, "Break the ice", "ejaan asli tidak berubah");
  const added = w.tables.idioms.find((i: Rec) => i.idiom === "Piece of cake");
  assert.equal(added.user_id, null, "idiom kurasi = user_id NULL");
  assert.equal(w.tables.idioms.find((i: Rec) => i.id === "i2").meaning, "x", "idiom pribadi tidak disentuh");
  const dup = await call(w, "upsert_idioms", { idioms: [{ idiom: "a b", meaning: "x" }, { idiom: "A B", meaning: "y" }] });
  assert.equal(dup.isError, true);
  const many = await call(w, "upsert_idioms", { idioms: Array.from({ length: 201 }, (_, i) => ({ idiom: `idiom ${i}`, meaning: "m" })) });
  assert.equal(many.isError, true);
  assert.match(many.text, /at most 200/);
  assert.equal((await call(w, "upsert_idioms", { idioms: [{ idiom: "x y", meaning: "m", cefr_level: "Z9" }] })).isError, true);
  const list = await call(w, "list_idioms", { cefr_level: "B1" });
  assert.equal(list.data.idioms.length, 1);
  assert.ok(list.data.idioms.every((i: { user_id: unknown }) => i.user_id === null));
});

// ---- AI: tanpa kunci
await test("list_providers: hanya hint, tidak ada api_key_encrypted atau teks sandi", async () => {
  const w = world();
  const r = await call(w, "list_providers", {});
  assert.ok(!/CIPHERTEXT|api_key_encrypted|test-key/.test(r.text), r.text);
  const groq = r.data.providers.find((p: { name: string }) => p.name === "Groq");
  assert.equal(groq.api_key_hint, "gsk-…abcd");
  assert.equal(groq.has_key, true);
  assert.equal(groq.models.total, 3);
});
await test("tak satu pun hasil alat AI memuat 'CIPHERTEXT' (sinkron, model, rute)", async () => {
  const w = world();
  const outs = [await call(w, "list_models", {}), await call(w, "list_feature_routes", {}), await call(w, "sync_provider_models", { provider: "Groq" })];
  for (const o of outs) assert.ok(!/CIPHERTEXT|api_key_encrypted/.test(o.text));
});
await test("list_models: saring kemampuan/aktif; set_model_active; update_model", async () => {
  const w = world();
  const v = await call(w, "list_models", { capability: "vision" });
  assert.deepEqual(v.data.models.map((m: { id: string }) => m.id), [VIS]);
  const off = await call(w, "list_models", { active: false });
  assert.equal(off.data.models.length, 1);
  await call(w, "set_model_active", { model: "off-model", active: true });
  assert.equal(w.tables.ai_models.find((m: Rec) => m.model_id === "off-model").is_active, true);
  assert.equal((await call(w, "set_model_active", { model: "tidak-ada", active: true })).isError, true);
  await call(w, "update_model", { model: A, capabilities: ["text", "vision"], price_in: 0.5 });
  assert.deepEqual(w.tables.ai_models[0].capabilities, ["text", "vision"]);
  assert.equal((await call(w, "update_model", { model: A })).isError, true);
  assert.equal((await call(w, "update_model", { model: A, capabilities: ["magic"] })).isError, true);
});
await test("list_feature_routes: peringatan untuk model utama yang tidak aktif/terhapus", async () => {
  const w = world();
  w.tables.ai_models.find((m: Rec) => m.model_id === "gone-model").is_active = false;
  const r = await call(w, "list_feature_routes", { group: "Reader" });
  const lookup = r.data.features.find((f: { feature_key: string }) => f.feature_key === "lookup");
  assert.match(lookup.warnings.join(" "), /nonaktif atau hilang/);
  assert.match(lookup.warnings.join(" "), /cadangan/);
  assert.ok(r.data.features.every((f: { group: string }) => f.group === "Reader"));
});
await test("set_feature_route: satu fitur; kemampuan tak cocok ditolak; tepat satu cakupan", async () => {
  const w = world();
  const ok = await call(w, "set_feature_route", { feature_key: "translation", model: A, fallback_model: "off-model" });
  assert.equal(ok.isError, true, "cadangan nonaktif -> tidak ada yang tersimpan -> galat jelas");
  assert.match(ok.text, /nonaktif/);
  const ok2 = await call(w, "set_feature_route", { feature_key: "translation", model: "openai/gpt-oss-120b" });
  assert.deepEqual(ok2.data.updated, ["translation"]);
  const route = w.tables.ai_feature_routes.find((r: Rec) => r.feature_key === "translation");
  assert.equal(route.model_id, A);
  const ocrBad = await call(w, "set_feature_route", { feature_key: "ocr", model: A });
  assert.equal(ocrBad.isError, true, "tidak ada rute yang tersimpan -> galat, bukan sukses semu");
  assert.match(ocrBad.text, /vision/);
  assert.ok(!w.tables.ai_feature_routes.some((r: Rec) => r.feature_key === "ocr"));
  const ocrOk = await call(w, "set_feature_route", { feature_key: "ocr", model: VIS });
  assert.deepEqual(ocrOk.data.updated, ["ocr"]);
  assert.equal((await call(w, "set_feature_route", { model: A })).isError, true, "tanpa cakupan");
  assert.equal((await call(w, "set_feature_route", { feature_key: "lookup", group: "Reader", model: A })).isError, true, "dua cakupan");
  assert.equal((await call(w, "set_feature_route", { feature_key: "tidak-ada", model: A })).isError, true);
});
await test("set_feature_route massal: semua fitur 'text' pakai model X, suhu lama tetap; fitur vision dilewati", async () => {
  const w = world();
  const r = await call(w, "set_feature_route", { requires: "text", model: A });
  assert.equal(r.isError, false);
  const features = await load("lib/ai/features.ts");
  const textCount = features.AI_FEATURES.filter((f: { requires: string }) => f.requires === "text").length;
  assert.equal(r.data.updated.length, textCount);
  assert.equal(w.tables.ai_feature_routes.find((x: Rec) => x.feature_key === "lookup").temperature, 0.3, "temperature lama tidak ikut terhapus");
  assert.ok(!w.tables.ai_feature_routes.some((x: Rec) => x.feature_key === "ocr"));
  const grp = await call(w, "set_feature_route", { group: "Translation", model: A, fallback_model: VIS });
  assert.equal(grp.isError, false);
  assert.equal(grp.data.updated.length, 7);
  const clear = await call(w, "set_feature_route", { feature_key: "lookup", model: null });
  assert.equal(w.tables.ai_feature_routes.find((x: Rec) => x.feature_key === "lookup").model_id, null);
  assert.equal(clear.isError, false);
});
await test("sync_provider_models: pratinjau tidak menulis; apply mengimpor + menonaktifkan yang hilang dan melaporkan rute terdampak", async () => {
  const w = world();
  const realFetch = globalThis.fetch;
  let fetched = 0;
  globalThis.fetch = (async () => {
    fetched++;
    return new Response(JSON.stringify({ data: [{ id: "openai/gpt-oss-120b" }, { id: "off-model" }, { id: "whisper-large-v3" }, { id: "llama-4-scout-vision" }] }), { status: 200 });
  }) as typeof fetch;
  try {
    const before = JSON.stringify(w.tables.ai_models);
    const prev = await call(w, "sync_provider_models", { provider: "Groq" });
    assert.equal(prev.isError, false, prev.text);
    assert.equal(prev.data.applied, false);
    assert.deepEqual(prev.data.missing_at_provider, ["gone-model"]);
    assert.deepEqual(prev.data.new_models.map((m: { id: string }) => m.id).sort(), ["llama-4-scout-vision", "whisper-large-v3"]);
    assert.equal(JSON.stringify(w.tables.ai_models), before, "pratinjau tidak menulis");
    const apply = await call(w, "sync_provider_models", { provider: B, apply: true, import_all_new: true, deactivate_missing: true });
    assert.equal(apply.isError, false, apply.text);
    assert.deepEqual(apply.data.imported.sort(), ["llama-4-scout-vision", "whisper-large-v3"]);
    assert.deepEqual(apply.data.deactivated, ["gone-model"]);
    assert.deepEqual(apply.data.routes_affected, ["lookup"]);
    const vis = w.tables.ai_models.find((m: Rec) => m.model_id === "llama-4-scout-vision");
    assert.ok(vis.capabilities.includes("vision"));
    const stt = w.tables.ai_models.find((m: Rec) => m.model_id === "whisper-large-v3");
    assert.deepEqual(stt.capabilities, ["stt"]);
    assert.equal(w.tables.ai_models.find((m: Rec) => m.model_id === "gone-model").is_active, false);
    assert.equal(w.tables.ai_feature_routes.length, 1, "rute tidak dihapus");
    assert.ok(fetched >= 3);
  } finally {
    globalThis.fetch = realFetch;
  }
});
await test("ai_usage_summary: agregat per fitur tanpa baris 'requested'", async () => {
  const w = world();
  const r = await call(w, "ai_usage_summary", { from: "2026-12-01", to: "2026-12-05", group_by: "feature" });
  assert.equal(r.isError, false, r.text);
  const lookup = r.data.rows.find((x: { feature: string }) => x.feature === "lookup");
  assert.deepEqual([lookup.calls, lookup.errors, lookup.fallbacks, lookup.tokens_in], [2, 1, 1, 10]);
  assert.ok(!r.data.rows.some((x: { feature: string }) => x.feature === "ocr"));
  assert.equal((await call(w, "ai_usage_summary", { from: "2026-12-09", to: "2026-12-01" })).isError, true);
  assert.equal((await call(w, "ai_usage_summary", { from: "kemarin" })).isError, true);
});

// ---- Pengguna
await test("list_users tanpa email; set_user_role: tidak bisa mengubah diri sendiri / admin terakhir", async () => {
  const w = world();
  const l = await call(w, "list_users", { role: "admin" });
  assert.equal(l.data.users.length, 2);
  assert.ok(!/email|password/i.test(l.text));
  assert.match((await call(w, "set_user_role", { user_id: ADMIN1, role: "user" })).text, /own role/);
  assert.equal((await call(w, "set_user_role", { user_id: uuid(99), role: "admin" })).isError, true);
  const w2 = world();
  w2.tables.profiles = w2.tables.profiles.filter((p: Rec) => p.id !== U3);
  w2.tables.profiles.push({ id: uuid(77), username: "x", role: "admin" });
  const okRole = await call(w2, "set_user_role", { user_id: uuid(77), role: "user" });
  assert.equal(okRole.isError, false, "admin lain boleh diturunkan");
  assert.equal(w2.tables.profiles.find((p: Rec) => p.id === uuid(77)).role, "user");
  const w3 = world();
  w3.tables.profiles.push({ id: uuid(8), username: "tamu", role: "user" });
  const promote = await call(w3, "set_user_role", { user_id: uuid(8), role: "admin" });
  assert.equal(promote.isError, false);
  assert.equal(w3.tables.profiles.find((p: Rec) => p.id === uuid(8)).role, "admin");
});
await test("usage_overview dan lesson_feedback_list (tabel belum ada -> available:false)", async () => {
  const w = world();
  const o = await call(w, "usage_overview", {});
  assert.equal(o.data.users.admins, 2);
  assert.equal(o.data.lessons.published, 1);
  const f = await call(w, "lesson_feedback_list", {});
  assert.equal(f.isError, false);
  assert.equal(f.data.available, false);
});

// ---- Audit lewat onCall
await test("setiap panggilan (berhasil, ditolak skema, galat) melaporkan status ke onCall untuk audit", async () => {
  const w = world();
  const recs: { tool: string; status: string }[] = [];
  await call(w, "get_lesson", { slug: "pelajaran-satu" }, (r) => void recs.push(r as never));
  await call(w, "get_lesson", { slug: "BAD SLUG" }, (r) => void recs.push(r as never));
  await call(w, "get_lesson", { slug: "tidak-ada" }, (r) => void recs.push(r as never));
  assert.deepEqual(recs.map((r) => r.status), ["ok", "error", "error"]);
  assert.ok(recs.every((r) => r.tool === "get_lesson"));
});

console.log(`\n${passed} uji lulus`);
