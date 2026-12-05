// Uji dispatcher JSON-RPC MCP, validator skema, token admin, audit, dan batas laju (spek docs/v6/13, M1–M6).
//   node --experimental-transform-types --no-warnings tests/mcp-server.test.mts <path-repo>
import assert from "node:assert/strict";
import { setup } from "./helpers/setup.mts";

const { load } = await setup(process.argv[2]);
const server = await load("lib/mcp/server.ts");
const auth = await load("lib/mcp/auth.ts");
const schema = await load("lib/mcp/schema.ts");
const examples = await load("lib/mcp/config-examples.ts");
const { ALL_TOOLS } = await load("lib/mcp/tools/index.ts");
const { ToolError } = await load("lib/mcp/types.ts");

let passed = 0;
async function test(name: string, fn: () => void | Promise<void>) {
  await fn();
  passed++;
  console.log(`ok - ${name}`);
}

const echo = {
  name: "echo",
  description: "Echo text back.",
  write: false,
  inputSchema: { type: "object", additionalProperties: false, required: ["text"], properties: { text: { type: "string", maxLength: 5 } } },
  handler: async (a: { text: string }) => ({ data: { said: a.text } }),
};
const boom = { name: "boom", description: "Always fails.", write: true, inputSchema: { type: "object", properties: {} }, handler: async () => { throw new Error("secret internal detail: postgres://user:pw@host"); } };
const polite = { name: "polite", description: "Fails with a safe message.", write: false, inputSchema: { type: "object", properties: {} }, handler: async () => { throw new ToolError("Not allowed because X."); } };
const calls: unknown[] = [];
const opts = { tools: [echo, boom, polite], ctx: { supabase: null, userId: "u", tokenId: "t" }, onCall: (r: unknown) => void calls.push(r) };
const rpc = (method: string, params?: unknown, id = 1) => ({ jsonrpc: "2.0", id, method, ...(params ? { params } : {}) });
const notify = (method: string) => ({ jsonrpc: "2.0", method });

// ---- M1: protokol
await test("initialize: versi protokol yang didukung dikembalikan, capabilities.tools ada", async () => {
  const r = await server.dispatch(rpc("initialize", { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "x", version: "1" } }), opts);
  assert.equal(r.result.protocolVersion, "2025-03-26");
  assert.ok(r.result.capabilities.tools);
  assert.equal(r.result.serverInfo.name, "lll-admin");
});
await test("initialize: versi tidak dikenal -> versi terbaru server", async () => {
  const r = await server.dispatch(rpc("initialize", { protocolVersion: "1999-01-01" }), opts);
  assert.equal(r.result.protocolVersion, server.SUPPORTED_PROTOCOL_VERSIONS[0]);
});
await test("notifikasi (tanpa id) tidak dijawab; respons klien diabaikan", async () => {
  assert.equal(await server.dispatch(notify("notifications/initialized"), opts), null);
  assert.equal(await server.dispatch({ jsonrpc: "2.0", id: 5, result: {} }, opts), null);
  const http = await server.handleBody(JSON.stringify(notify("notifications/initialized")), opts);
  assert.equal(http.status, 202);
  assert.equal(http.body, null);
});
await test("ping dijawab kosong", async () => {
  assert.deepEqual((await server.dispatch(rpc("ping"), opts)).result, {});
});
await test("tools/list: nama, deskripsi, inputSchema, anotasi", async () => {
  const r = await server.dispatch(rpc("tools/list"), opts);
  assert.equal(r.result.tools.length, 3);
  assert.equal(r.result.tools[0].inputSchema.type, "object");
  assert.equal(r.result.tools[0].annotations.readOnlyHint, true);
  assert.equal(r.result.tools[1].annotations.readOnlyHint, false);
});
await test("metode tidak dikenal -> -32601; jsonrpc salah -> -32600", async () => {
  assert.equal((await server.dispatch(rpc("resources/list"), opts)).error.code, -32601);
  assert.equal((await server.dispatch({ id: 1, method: "ping" }, opts)).error.code, -32600);
  assert.equal((await server.dispatch([], opts)).error.code, -32600);
});
await test("tools/call: alat tidak dikenal -> -32602", async () => {
  const r = await server.dispatch(rpc("tools/call", { name: "nope", arguments: {} }), opts);
  assert.equal(r.error.code, -32602);
});
await test("tools/call: sukses mengembalikan content teks + structuredContent dan memanggil onCall", async () => {
  calls.length = 0;
  const r = await server.dispatch(rpc("tools/call", { name: "echo", arguments: { text: "hi" } }), opts);
  assert.equal(r.result.isError, undefined);
  assert.deepEqual(r.result.structuredContent, { said: "hi" });
  assert.equal(JSON.parse(r.result.content[0].text).said, "hi");
  assert.deepEqual(calls[0], { tool: "echo", args: { text: "hi" }, status: "ok" });
});
await test("tools/call: argumen di luar skema ditolak (isError), handler tidak jalan", async () => {
  calls.length = 0;
  for (const args of [{}, { text: "terlalu panjang" }, { text: "a", extra: 1 }, { text: 5 }]) {
    const r = await server.dispatch(rpc("tools/call", { name: "echo", arguments: args }), opts);
    assert.equal(r.result.isError, true, JSON.stringify(args));
    assert.match(r.result.content[0].text, /Invalid arguments for echo/);
  }
  assert.ok((calls as { status: string }[]).every((c) => c.status === "error"));
});
await test("tools/call: galat internal disamarkan; ToolError tampil apa adanya", async () => {
  const a = await server.dispatch(rpc("tools/call", { name: "boom", arguments: {} }), opts);
  assert.equal(a.result.isError, true);
  assert.ok(!a.result.content[0].text.includes("postgres://"), "detail internal tidak boleh bocor");
  const b = await server.dispatch(rpc("tools/call", { name: "polite", arguments: {} }), opts);
  assert.equal(b.result.content[0].text, "Not allowed because X.");
});
await test("body: JSON rusak -> 400 -32700; terlalu besar -> 413; batch diproses", async () => {
  assert.equal((await server.handleBody("{oops", opts)).status, 400);
  assert.equal((await server.handleBody("x".repeat(server.MAX_BODY_BYTES + 1), opts)).status, 413);
  const batch = await server.handleBody(JSON.stringify([rpc("ping", undefined, 1), rpc("ping", undefined, 2), notify("notifications/initialized")]), opts);
  assert.equal(batch.status, 200);
  assert.equal(batch.body.length, 2);
});

// ---- validator skema
await test("validator: tipe, enum, rentang, pola, array, properti tak dikenal", () => {
  const s = {
    type: "object", additionalProperties: false, required: ["a"],
    properties: { a: { type: "integer", minimum: 1, maximum: 3 }, b: { type: "string", enum: ["x", "y"] }, c: { type: "array", maxItems: 2, items: { type: "string", pattern: "^z" } }, d: { type: ["string", "null"] } },
  };
  assert.deepEqual(schema.validate({ a: 2, b: "x", c: ["zz"], d: null }, s), []);
  assert.ok(schema.validate({ a: 0 }, s).length === 1);
  assert.ok(schema.validate({ a: 1.5 }, s).length === 1);
  assert.ok(schema.validate({ a: 1, b: "q" }, s).length === 1);
  assert.ok(schema.validate({ a: 1, c: ["x"] }, s).length === 1);
  assert.ok(schema.validate({ a: 1, c: ["z", "z", "z"] }, s).length === 1);
  assert.ok(schema.validate({ a: 1, zzz: 1 }, s).some((e: string) => /unknown field/.test(e)));
  assert.ok(schema.validate({}, s).some((e: string) => /required/.test(e)));
});

// ---- M2: token
await test("token: format, hash SHA-256 heksadesimal, bearer parser", () => {
  const t = auth.generateToken();
  assert.ok(t.startsWith("lllmcp_") && t.length > 40);
  assert.notEqual(t, auth.generateToken());
  const h = auth.hashToken(t);
  assert.match(h, /^[0-9a-f]{64}$/);
  assert.ok(auth.hashesEqual(h, auth.hashToken(t)));
  assert.ok(!auth.hashesEqual(h, auth.hashToken(t + "x")));
  assert.equal(auth.parseBearer(`Bearer ${t}`), t);
  assert.equal(auth.parseBearer(`bearer ${t}`), t);
  assert.equal(auth.parseBearer("Bearer sk-live-123"), null);
  assert.equal(auth.parseBearer(""), null);
  assert.equal(auth.parseBearer(`Basic ${t}`), null);
});
await test("token: dicabut, kedaluwarsa, bukan admin (403), admin sah", () => {
  const now = new Date("2026-12-05T12:00:00Z");
  const base = { id: "t", user_id: "u", expires_at: "2026-12-31T00:00:00Z", revoked_at: null };
  assert.deepEqual(auth.evaluateToken(base, "admin", now), { ok: true });
  assert.equal(auth.evaluateToken(null, "admin", now).status, 401);
  assert.equal(auth.evaluateToken({ ...base, revoked_at: "2026-12-01T00:00:00Z" }, "admin", now).status, 401);
  assert.equal(auth.evaluateToken({ ...base, expires_at: "2026-12-05T11:59:59Z" }, "admin", now).status, 401);
  const user = auth.evaluateToken(base, "user", now);
  assert.equal(user.status, 403);
  assert.equal(auth.evaluateToken(base, null, now).status, 403);
  assert.equal(auth.expiryFromDays(30, now), "2027-01-04T12:00:00.000Z");
});
await test("Origin: tanpa Origin boleh; Origin lain ditolak (DNS rebinding)", () => {
  assert.ok(auth.originAllowed(null, "app.example.com"));
  assert.ok(auth.originAllowed("https://app.example.com", "app.example.com"));
  assert.ok(!auth.originAllowed("https://evil.example", "app.example.com"));
  assert.ok(!auth.originAllowed("not a url", "app.example.com"));
});

// ---- M4: audit + laju
await test("ringkasan audit: rahasia disembunyikan, string panjang dipotong, array diringkas", () => {
  const s = auth.summarizeArgs({ slug: "a", body_md: "x".repeat(500), api_key: "sk-secret", nested: { token: "t", ok: 1 }, list: [1, 2, 3, 4, 5, 6, 7] });
  assert.equal(s.api_key, "[hidden]");
  assert.equal(s.nested.token, "[hidden]");
  assert.ok(s.body_md.length < 160 && s.body_md.includes("500 chars"));
  assert.equal(s.list.length, 6);
  assert.ok(!JSON.stringify(s).includes("sk-secret"));
  const ok = auth.summarizeArgs({ feature_key: "ocr", max_tokens: 100, authorization: "Bearer x", access_token: "y" });
  assert.equal(ok.feature_key, "ocr");
  assert.equal(ok.max_tokens, 100);
  assert.equal(ok.authorization, "[hidden]");
  assert.equal(ok.access_token, "[hidden]");
});
await test("batas laju per token: jendela geser", () => {
  const rl = auth.createRateLimiter(3, 1000);
  assert.ok(rl.take("a", 0) && rl.take("a", 10) && rl.take("a", 20));
  assert.ok(!rl.take("a", 30));
  assert.ok(rl.take("b", 30), "kunci lain tidak terpengaruh");
  assert.ok(rl.take("a", 1500), "jendela bergeser");
});

// ---- M3/M4/M6: katalog alat
await test("katalog alat: semua alat dari spek ada, deskripsi Inggris, skema objek ketat", () => {
  const names = ALL_TOOLS.map((t: { name: string }) => t.name);
  const spec = ["list_lessons", "get_lesson", "update_lesson", "list_subjects", "list_units", "update_unit", "list_grammar_topics", "upsert_grammar_topic", "list_texts", "create_text", "update_text", "set_text_status", "list_idioms", "upsert_idioms", "search_core_words", "list_providers", "list_models", "sync_provider_models", "set_model_active", "list_feature_routes", "set_feature_route", "ai_usage_summary", "list_users", "set_user_role", "usage_overview", "lesson_feedback_list", "delete_text"];
  for (const n of spec) assert.ok(names.includes(n), `alat ${n} hilang`);
  assert.equal(new Set(names).size, names.length, "nama alat unik");
  for (const t of ALL_TOOLS) {
    assert.ok(t.description.length > 20 && t.description.length < 700, `${t.name}: deskripsi`);
    assert.ok(!/[àèìòùáéíóúãõç]|\b(dan|yang|untuk)\b/i.test(t.description), `${t.name}: deskripsi harus bahasa Inggris`);
    assert.equal(t.inputSchema.type, "object");
    assert.equal(t.inputSchema.additionalProperties, false, `${t.name}: additionalProperties:false`);
  }
});
await test("M4: tidak ada alat yang menyentuh API key (nama atau skema)", () => {
  for (const t of ALL_TOOLS) {
    const blob = JSON.stringify({ n: t.name, s: t.inputSchema });
    assert.ok(!/api_key(?!_hint)|secret|password|api_key_encrypted/i.test(blob.replace(/api_key_hint/g, "")), `${t.name}: skema menyebut kunci`);
    assert.ok(!/(set|get|read|write|update)_?(provider_)?(api_)?key/i.test(t.name), `${t.name}: nama alat tentang kunci`);
    assert.ok(!/delete_(user|account|provider|model)/i.test(t.name), `${t.name}: tidak ada hapus akun/provider`);
  }
});
await test("M4: satu-satunya alat hapus permanen adalah delete_text dan butuh confirm:true", async () => {
  const destructive = ALL_TOOLS.filter((t: { name: string }) => /^(delete|remove|drop|purge)_/.test(t.name)).map((t: { name: string }) => t.name);
  assert.deepEqual(destructive, ["delete_text"]);
  const del = ALL_TOOLS.find((t: { name: string }) => t.name === "delete_text");
  const noConfirm = await server.dispatch(rpc("tools/call", { name: "delete_text", arguments: { id: "00000000-0000-0000-0000-000000000000" } }), { tools: ALL_TOOLS, ctx: { supabase: null, userId: "u", tokenId: "t" } });
  assert.equal(noConfirm.result.isError, true);
  const falseConfirm = await server.dispatch(rpc("tools/call", { name: "delete_text", arguments: { id: "00000000-0000-0000-0000-000000000000", confirm: false } }), { tools: ALL_TOOLS, ctx: { supabase: null, userId: "u", tokenId: "t" } });
  assert.equal(falseConfirm.result.isError, true);
  assert.deepEqual(del.inputSchema.required.sort(), ["confirm", "id"]);
});
await test("M5: contoh konfigurasi memuat URL, header Bearer, dan sintaks per klien", () => {
  const e = examples.buildExamples("https://x.example/api/mcp", "lllmcp_abc");
  assert.match(e.claudeCode, /^claude mcp add --transport http lll-admin https:\/\/x\.example\/api\/mcp --header "Authorization: Bearer lllmcp_abc"$/);
  const cfg = JSON.parse(e.claudeDesktop);
  assert.equal(cfg.mcpServers["lll-admin"].args[2], "https://x.example/api/mcp");
  assert.equal(cfg.mcpServers["lll-admin"].env.LLL_MCP_AUTH, "Bearer lllmcp_abc");
  assert.ok(!cfg.mcpServers["lll-admin"].args.join(" ").includes("lllmcp_abc"), "token tidak masuk args proses");
  assert.match(e.codex, /\[mcp_servers\.lll-admin\]\nurl = "https:\/\/x\.example\/api\/mcp"\nbearer_token_env_var = "LLL_MCP_TOKEN"/);
  assert.match(examples.buildExamples("https://x/api/mcp").claudeCode, /PASTE_YOUR_TOKEN/);
});

console.log(`\n${passed} uji lulus`);
