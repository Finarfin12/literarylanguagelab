// Uji alur OAuth MCP dengan Supabase palsu lokal (spek docs/v6/21, bagian B): register -> authorize -> token -> refresh -> revoke,
// semua kasus tolak, scope, origin, pencabutan, token manual tetap jalan, batas laju, dan tidak ada rahasia di audit atau log.
//   node --experimental-transform-types --no-warnings tests/mcp-oauth-flow.test.mts <path-repo>
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { setup } from "./helpers/setup.mts";
import { createFakeSupabase } from "./helpers/fake-supabase.mts";

const { load } = await setup(process.argv[2]);
const oauth = await load("lib/mcp/oauth.ts");
const consent = await load("lib/mcp/oauth-consent.ts");
const oh = await load("lib/mcp/oauth-http.ts");
const mh = await load("lib/mcp/http.ts");
const auth = await load("lib/mcp/auth.ts");
const { ALL_TOOLS } = await load("lib/mcp/tools/index.ts");
const core = await load("lib/mcp/oauth-core.ts");

// Tangkap semua keluaran konsol: tidak boleh ada token, kode, atau cookie.
const logged: string[] = [];
for (const k of ["log", "info", "warn", "error", "debug"] as const) {
  const orig = console[k].bind(console);
  console[k] = (...a: unknown[]) => {
    const line = a.map(String).join(" ");
    if (!/^(ok - |\d+ uji lulus)/.test(line)) logged.push(line);
    orig(...a);
  };
}

let passed = 0;
async function test(name: string, fn: () => void | Promise<void>) {
  oh.limiters.register.reset();
  oh.limiters.token.reset();
  mh.tokenLimiter.reset();
  mh.failLimiter.reset();
  await fn();
  passed++;
  console.log(`ok - ${name}`);
}

const HOST_A = "www.literarylanguagelab.my.id";
const HOST_B = "literarylanguagelab-git-v6-mcp-oauth-finarfin12s-projects.vercel.app";
const ADMIN = "11111111-1111-4111-8111-111111111111";
const PLAIN = "22222222-2222-4222-8222-222222222222";
const REDIRECT = "http://127.0.0.1:33418/callback";
const verifier = () => randomBytes(32).toString("base64url");
const challengeOf = (v: string) => createHash("sha256").update(v).digest("base64url");

function world() {
  const fake = createFakeSupabase({
    profiles: [{ id: ADMIN, role: "admin" }, { id: PLAIN, role: "user" }],
    mcp_oauth_clients: [], mcp_oauth_grants: [], mcp_oauth_codes: [], mcp_oauth_tokens: [],
    admin_mcp_tokens: [], admin_mcp_audit: [], admin_audit_log: [],
  });
  return fake;
}
const req = (host: string, path: string, init: RequestInit & { form?: Record<string, string>; json?: unknown } = {}) => {
  const headers = new Headers(init.headers);
  headers.set("x-forwarded-host", host);
  headers.set("x-forwarded-proto", "https");
  let body = init.body;
  if (init.form) { headers.set("content-type", "application/x-www-form-urlencoded"); body = new URLSearchParams(init.form).toString(); }
  if (init.json !== undefined) { headers.set("content-type", "application/json"); body = JSON.stringify(init.json); }
  return new Request(`https://${host}${path}`, { method: init.method ?? (init.form !== undefined || init.json !== undefined || body ? "POST" : "GET"), headers, body });
};
const readJson = async (r: Response) => (r.status === 204 || r.status === 202 ? null : await r.json());
const rpc = (method: string, params?: unknown, id = 1) => ({ jsonrpc: "2.0", id, method, ...(params ? { params } : {}) });

type Fake = ReturnType<typeof world>;
const mcp = (fake: Fake, host: string, token: string | null, body: unknown) =>
  mh.handleMcpRequest(req(host, "/api/mcp", { json: body, headers: token ? { authorization: `Bearer ${token}` } : {} }), { supabase: fake.client, tools: ALL_TOOLS });

async function registerClient(fake: Fake, host = HOST_A, redirectUris = [REDIRECT]) {
  const res = await oh.handleRegister(req(host, "/api/oauth/register", { json: { client_name: "Claude Code", redirect_uris: redirectUris, token_endpoint_auth_method: "none", grant_types: ["authorization_code", "refresh_token"] } }), fake.client);
  assert.equal(res.status, 201);
  return (await res.json()).client_id as string;
}

/** Authorize sebagai pengguna `user`; mengembalikan {code, state, iss, v} atau hasil ConsentView/Decision. */
async function authorize(fake: Fake, clientId: string, o: { host?: string; user?: { id: string; isAdmin: boolean } | null; scope?: string; redirect?: string; allowWrite?: boolean; allow?: boolean } = {}) {
  const host = o.host ?? HOST_A;
  const info = oauth.deriveOrigin({ host });
  const v = verifier();
  const state = "st-" + randomBytes(4).toString("hex");
  const params: Record<string, string> = { response_type: "code", client_id: clientId, redirect_uri: o.redirect ?? REDIRECT, code_challenge: challengeOf(v), code_challenge_method: "S256", state };
  if (o.scope !== undefined) params.scope = o.scope;
  const user = o.user === undefined ? { id: ADMIN, isAdmin: true } : o.user;
  const view = await consent.decideConsent(fake.client, params, info, user, { allow: o.allow ?? true, allowWrite: o.allowWrite ?? true });
  return { view, v, state, params, info };
}
const codeFrom = (to: string) => { const u = new URL(to); return { code: u.searchParams.get("code")!, state: u.searchParams.get("state"), iss: u.searchParams.get("iss"), error: u.searchParams.get("error") }; };
const tokenReq = (fake: Fake, host: string, form: Record<string, string>) => oh.handleToken(req(host, "/api/oauth/token", { form }), fake.client);
async function fullFlow(fake: Fake, o: { scope?: string; host?: string; allowWrite?: boolean } = {}) {
  const host = o.host ?? HOST_A;
  const clientId = await registerClient(fake, host);
  const a = await authorize(fake, clientId, { host, scope: o.scope, allowWrite: o.allowWrite });
  assert.equal(a.view.kind, "redirect");
  const { code, state, iss } = codeFrom(a.view.to);
  assert.equal(state, a.state);
  assert.equal(iss, `https://${host}`);
  const res = await tokenReq(fake, host, { grant_type: "authorization_code", code, redirect_uri: REDIRECT, client_id: clientId, code_verifier: a.v });
  assert.equal(res.status, 200);
  const tokens = await res.json();
  return { clientId, a, code, tokens, host };
}

// ---- B1 alur lengkap
await test("B1 alur lengkap: 401 + WWW-Authenticate -> PRM -> ASM -> register -> authorize -> token -> tools/list -> refresh", async () => {
  const fake = world();
  const r401 = await mcp(fake, HOST_A, null, rpc("tools/list"));
  assert.equal(r401.status, 401);
  const challenge = r401.headers.get("www-authenticate")!;
  assert.match(challenge, /resource_metadata="https:\/\/www\.literarylanguagelab\.my\.id\/\.well-known\/oauth-protected-resource\/api\/mcp"/);
  assert.match(challenge, /scope="mcp:read mcp:write"/);

  const prm = await readJson(oh.handleProtectedResourceMetadata(req(HOST_A, "/.well-known/oauth-protected-resource/api/mcp")));
  assert.equal(prm.resource, `https://${HOST_A}/api/mcp`);
  assert.deepEqual(prm.authorization_servers, [`https://${HOST_A}`]);
  const asmRes = oh.handleAuthorizationServerMetadata(req(HOST_A, "/.well-known/oauth-authorization-server"));
  assert.equal(asmRes.headers.get("access-control-allow-origin"), "*");
  const asm = await readJson(asmRes);
  assert.equal(asm.registration_endpoint, `https://${HOST_A}/api/oauth/register`);

  const { clientId, tokens } = await fullFlow(fake);
  assert.match(tokens.access_token, /^lllat_/);
  assert.match(tokens.refresh_token, /^lllrt_/);
  assert.equal(tokens.token_type, "Bearer");
  assert.equal(tokens.expires_in, 3600);
  assert.equal(tokens.scope, "mcp:read mcp:write");

  const list = await mcp(fake, HOST_A, tokens.access_token, rpc("tools/list"));
  assert.equal(list.status, 200);
  const body = await list.json();
  assert.equal(body.result.tools.length, ALL_TOOLS.length);
  assert.equal(ALL_TOOLS.length, 29, "29 alat sesuai PRD");

  // refresh: token baru jalan, refresh lama ditolak
  const ref = await tokenReq(fake, HOST_A, { grant_type: "refresh_token", refresh_token: tokens.refresh_token, client_id: clientId });
  assert.equal(ref.status, 200);
  const next = await ref.json();
  assert.notEqual(next.access_token, tokens.access_token);
  assert.notEqual(next.refresh_token, tokens.refresh_token);
  assert.equal((await mcp(fake, HOST_A, next.access_token, rpc("tools/list"))).status, 200);
  const reuse = await tokenReq(fake, HOST_A, { grant_type: "refresh_token", refresh_token: tokens.refresh_token, client_id: clientId });
  assert.equal(reuse.status, 400);
  assert.equal((await reuse.json()).error, "invalid_grant");
  // B5 (sekaligus): pemakaian ulang refresh lama mencabut seluruh grant, jadi akses baru langsung 401
  const after = await mcp(fake, HOST_A, next.access_token, rpc("tools/list"));
  assert.equal(after.status, 401);
  assert.match(after.headers.get("www-authenticate")!, /error="invalid_token"/);
  assert.ok(fake.tables.mcp_oauth_grants.every((g: { revoked_at: string | null }) => g.revoked_at));
});

// ---- B2, B3, B4
await test("B2 kode dipakai dua kali: kedua ditolak dan grant dicabut", async () => {
  const fake = world();
  const { clientId, a, code, tokens } = await fullFlow(fake);
  const second = await tokenReq(fake, HOST_A, { grant_type: "authorization_code", code, redirect_uri: REDIRECT, client_id: clientId, code_verifier: a.v });
  assert.equal(second.status, 400);
  assert.equal((await second.json()).error, "invalid_grant");
  assert.equal((await mcp(fake, HOST_A, tokens.access_token, rpc("ping"))).status, 401, "token dari kode yang dipakai ulang ikut dicabut");
  assert.ok(fake.tables.mcp_oauth_grants.every((g: { revoked_at: string | null }) => g.revoked_at));
});
await test("B3 kode setelah 60 detik ditolak", async () => {
  const fake = world();
  const clientId = await registerClient(fake);
  const a = await authorize(fake, clientId);
  const { code } = codeFrom(a.view.to);
  const row = fake.tables.mcp_oauth_codes[0];
  const ttl = new Date(row.expires_at).getTime() - Date.now();
  assert.ok(ttl > 55_000 && ttl <= 60_500, `kode berlaku ±60 detik (${ttl} ms)`);
  row.expires_at = new Date(Date.now() - 1000).toISOString();
  const res = await tokenReq(fake, HOST_A, { grant_type: "authorization_code", code, redirect_uri: REDIRECT, client_id: clientId, code_verifier: a.v });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error, "invalid_grant");
  assert.equal(fake.tables.mcp_oauth_tokens.length, 0);
});
await test("B4 redirect_uri atau client_id berbeda, PKCE salah, resource asing: invalid_grant tanpa token", async () => {
  const cases: [string, (c: { clientId: string; other: string; v: string }) => Record<string, string>][] = [
    ["redirect_uri beda", (c) => ({ redirect_uri: "http://127.0.0.1:33418/lain", client_id: c.clientId, code_verifier: c.v })],
    ["client_id beda", (c) => ({ redirect_uri: REDIRECT, client_id: c.other, code_verifier: c.v })],
    ["PKCE salah", (c) => ({ redirect_uri: REDIRECT, client_id: c.clientId, code_verifier: verifier() })],
  ];
  for (const [label, build] of cases) {
    const fake = world();
    const clientId = await registerClient(fake);
    const other = await registerClient(fake);
    const a = await authorize(fake, clientId);
    const { code } = codeFrom(a.view.to);
    const res = await tokenReq(fake, HOST_A, { grant_type: "authorization_code", code, ...build({ clientId, other, v: a.v }) });
    assert.equal(res.status, 400, label);
    assert.equal((await res.json()).error, "invalid_grant", label);
    assert.equal(fake.tables.mcp_oauth_tokens.length, 0, label);
  }
  const fake = world();
  const clientId = await registerClient(fake);
  const a = await authorize(fake, clientId);
  const { code } = codeFrom(a.view.to);
  const res = await tokenReq(fake, HOST_A, { grant_type: "authorization_code", code, redirect_uri: REDIRECT, client_id: clientId, code_verifier: a.v, resource: "https://evil.example/api/mcp" });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error, "invalid_target");
});

// ---- B6, B7, B8
await test("B6 non-admin di halaman izin: penolakan, tanpa kode, tanpa baris grant", async () => {
  const fake = world();
  const clientId = await registerClient(fake);
  const info = oauth.deriveOrigin({ host: HOST_A });
  const v = verifier();
  const params = { response_type: "code", client_id: clientId, redirect_uri: REDIRECT, code_challenge: challengeOf(v), code_challenge_method: "S256", state: "s" };
  const view = await consent.evaluateConsent(fake.client, params, info, { id: PLAIN, isAdmin: false });
  assert.equal(view.kind, "forbidden");
  const decided = await consent.decideConsent(fake.client, params, info, { id: PLAIN, isAdmin: false }, { allow: true, allowWrite: true });
  assert.equal(decided.kind, "forbidden");
  assert.equal(fake.tables.mcp_oauth_codes.length, 0);
  assert.equal(fake.tables.mcp_oauth_grants.length, 0);
  // belum login -> login dengan next ke halaman authorize
  const anon = await consent.evaluateConsent(fake.client, params, info, null);
  assert.equal(anon.kind, "login");
  assert.equal(oauth.safeNext(anon.next), anon.next);
  assert.match(anon.next, /^\/oauth\/authorize\?/);
});
await test("B7 Tolak: redirect error=access_denied dengan state asli dan iss", async () => {
  const fake = world();
  const clientId = await registerClient(fake);
  const a = await authorize(fake, clientId, { allow: false });
  assert.equal(a.view.kind, "redirect");
  const r = codeFrom(a.view.to);
  assert.equal(r.error, "access_denied");
  assert.equal(r.state, a.state);
  assert.equal(r.code, null);
  assert.equal(fake.tables.mcp_oauth_codes.length, 0);
  assert.equal(fake.tables.mcp_oauth_grants.length, 0);
});
await test("state panjang dipertahankan utuh pada persetujuan dan penolakan", async () => {
  const fake = world();
  const clientId = await registerClient(fake);
  const state = "st:" + "x".repeat(900) + "+/=%";
  for (const allow of [true, false]) {
    const a = await authorize(fake, clientId);
    const params = { ...a.params, state };
    const view = await consent.decideConsent(fake.client, params, a.info, { id: ADMIN, isAdmin: true }, { allow, allowWrite: true });
    assert.equal(view.kind, "redirect");
    assert.equal(codeFrom(view.to).state, state);
  }
});
await test("B8 client_id tak dikenal atau redirect_uri tak terdaftar: halaman galat tanpa redirect", async () => {
  const fake = world();
  const info = oauth.deriveOrigin({ host: HOST_A });
  const base = { response_type: "code", redirect_uri: REDIRECT, code_challenge: challengeOf(verifier()), code_challenge_method: "S256", state: "s" };
  const unknown = await consent.evaluateConsent(fake.client, { ...base, client_id: "lllc_tidak-ada" }, info, { id: ADMIN, isAdmin: true });
  assert.equal(unknown.kind, "error");
  const clientId = await registerClient(fake);
  const wrongUri = await consent.evaluateConsent(fake.client, { ...base, client_id: clientId, redirect_uri: "https://evil.example/cb" }, info, { id: ADMIN, isAdmin: true });
  assert.equal(wrongUri.kind, "error");
  const wrongDecide = await consent.decideConsent(fake.client, { ...base, client_id: clientId, redirect_uri: "https://evil.example/cb" }, info, { id: ADMIN, isAdmin: true }, { allow: true, allowWrite: true });
  assert.equal(wrongDecide.kind, "error");
  assert.equal(fake.tables.mcp_oauth_codes.length, 0);
  // galat parameter lain -> redirect dengan error (client dan redirect_uri valid)
  const noPkce = await consent.evaluateConsent(fake.client, { response_type: "code", client_id: clientId, redirect_uri: REDIRECT, state: "zz" }, info, { id: ADMIN, isAdmin: true });
  assert.equal(noPkce.kind, "redirect");
  assert.equal(codeFrom(noPkce.to).error, "invalid_request");
  assert.equal(codeFrom(noPkce.to).state, "zz");
  const plain = await consent.evaluateConsent(fake.client, { ...base, client_id: clientId, code_challenge_method: "plain" }, info, { id: ADMIN, isAdmin: true });
  assert.equal(codeFrom(plain.to).error, "invalid_request");
  const badScope = await consent.evaluateConsent(fake.client, { ...base, client_id: clientId, scope: "root" }, info, { id: ADMIN, isAdmin: true });
  assert.equal(codeFrom(badScope.to).error, "invalid_scope");
  const badRes = await consent.evaluateConsent(fake.client, { ...base, client_id: clientId, resource: "https://evil.example/api/mcp" }, info, { id: ADMIN, isAdmin: true });
  assert.equal(codeFrom(badRes.to).error, "invalid_target");
  const okRes = await consent.evaluateConsent(fake.client, { ...base, client_id: clientId, resource: `https://${HOST_A}/api/mcp` }, info, { id: ADMIN, isAdmin: true });
  assert.equal(okRes.kind, "consent");
  assert.equal(okRes.destination, "127.0.0.1:33418");
  assert.equal(okRes.asksWrite, true);
});

// ---- B9 scope
await test("B9 hanya mcp:read: alat tulis tidak ada di tools/list dan ditolak di tools/call", async () => {
  const fake = world();
  const { tokens } = await fullFlow(fake, { scope: "mcp:read" });
  assert.equal(tokens.scope, "mcp:read");
  const list = await (await mcp(fake, HOST_A, tokens.access_token, rpc("tools/list"))).json();
  const names = list.result.tools.map((t: { name: string }) => t.name);
  const writeNames = ALL_TOOLS.filter((t: { write: boolean }) => t.write).map((t: { name: string }) => t.name);
  assert.ok(writeNames.length > 0);
  for (const w of writeNames) assert.ok(!names.includes(w), `${w} tidak boleh tampil`);
  assert.equal(names.length, ALL_TOOLS.length - writeNames.length);
  const call = await (await mcp(fake, HOST_A, tokens.access_token, rpc("tools/call", { name: writeNames[0], arguments: {} }))).json();
  assert.equal(call.result.isError, true);
  assert.match(call.result.content[0].text, /mcp:write/);
  const denied = fake.tables.admin_mcp_audit.find((r: { status: string }) => r.status === "denied");
  assert.ok(denied && denied.grant_id, "penolakan alat tulis tercatat di audit dengan grant_id");
  // admin tidak mencentang "Izinkan mengubah data": minta read+write, dapat read saja
  const fake2 = world();
  const { tokens: t2 } = await fullFlow(fake2, { allowWrite: false });
  assert.equal(t2.scope, "mcp:read");
});

// ---- B10, B11
await test("B10 token terbit di origin A dipakai di origin B: 401; kode A ditukar di B: invalid_grant", async () => {
  const fake = world();
  const { tokens, clientId, a, code } = await fullFlow(fake, { host: HOST_A });
  const wrong = await mcp(fake, HOST_B, tokens.access_token, rpc("tools/list"));
  assert.equal(wrong.status, 401);
  assert.equal((await mcp(fake, HOST_A, tokens.access_token, rpc("tools/list"))).status, 200);
  // kode terbit di A, ditukar di B
  const fake2 = world();
  const c2 = await registerClient(fake2, HOST_A);
  const a2 = await authorize(fake2, c2, { host: HOST_A });
  const { code: code2 } = codeFrom(a2.view.to);
  const res = await tokenReq(fake2, HOST_B, { grant_type: "authorization_code", code: code2, redirect_uri: REDIRECT, client_id: c2, code_verifier: a2.v });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error, "invalid_grant");
  void clientId; void a; void code;
  // host asing ditolak di semua endpoint OAuth
  assert.equal(oh.handleAuthorizationServerMetadata(req("evil.example", "/.well-known/oauth-authorization-server")).status, 400);
  assert.equal((await oh.handleRegister(req("evil.example", "/api/oauth/register", { json: { redirect_uris: [REDIRECT] } }), fake.client)).status, 400);
  assert.equal((await tokenReq(fake, "evil.example", { grant_type: "refresh_token", refresh_token: "lllrt_x" })).status, 400);
});
await test("B11 admin diturunkan menjadi user: token akses 403 pada permintaan berikutnya; refresh ditolak", async () => {
  const fake = world();
  const { tokens, clientId } = await fullFlow(fake);
  assert.equal((await mcp(fake, HOST_A, tokens.access_token, rpc("ping"))).status, 200);
  fake.tables.profiles.find((p: { id: string }) => p.id === ADMIN).role = "user";
  assert.equal((await mcp(fake, HOST_A, tokens.access_token, rpc("ping"))).status, 403);
  const ref = await tokenReq(fake, HOST_A, { grant_type: "refresh_token", refresh_token: tokens.refresh_token, client_id: clientId });
  assert.equal(ref.status, 400);
});

// ---- pencabutan
await test("revoke: akses dicabut -> 401; revoke selalu 200; cabut grant dari Admin -> 401 dalam hitungan detik", async () => {
  const fake = world();
  const { tokens } = await fullFlow(fake);
  const ok = await oh.handleRevoke(req(HOST_A, "/api/oauth/revoke", { form: { token: tokens.access_token } }), fake.client);
  assert.equal(ok.status, 200);
  assert.equal((await mcp(fake, HOST_A, tokens.access_token, rpc("ping"))).status, 401);
  assert.equal((await oh.handleRevoke(req(HOST_A, "/api/oauth/revoke", { form: { token: "lllat_tidak-ada" } }), fake.client)).status, 200);
  assert.equal((await oh.handleRevoke(req(HOST_A, "/api/oauth/revoke", { form: {} }), fake.client)).status, 200);
  // cabut refresh -> seluruh grant
  const fake2 = world();
  const f2 = await fullFlow(fake2);
  await oh.handleRevoke(req(HOST_A, "/api/oauth/revoke", { form: { token: f2.tokens.refresh_token } }), fake2.client);
  assert.equal((await mcp(fake2, HOST_A, f2.tokens.access_token, rpc("ping"))).status, 401);
  // dari Admin -> MCP (revokeGrantById)
  const fake3 = world();
  const f3 = await fullFlow(fake3);
  assert.equal((await mcp(fake3, HOST_A, f3.tokens.access_token, rpc("ping"))).status, 200);
  await core.revokeGrantById(fake3.client, fake3.tables.mcp_oauth_grants[0].id);
  assert.equal((await mcp(fake3, HOST_A, f3.tokens.access_token, rpc("ping"))).status, 401);
});

// ---- B12 token manual
await test("B12 token manual lllmcp_ tetap jalan dan perilakunya tidak berubah", async () => {
  const fake = world();
  const token = auth.generateToken();
  fake.tables.admin_mcp_tokens.push({ id: "t-1", user_id: ADMIN, name: "laptop", token_hash: auth.hashToken(token), expires_at: new Date(Date.now() + 86_400_000).toISOString(), revoked_at: null });
  const list = await mcp(fake, HOST_A, token, rpc("tools/list"));
  assert.equal(list.status, 200);
  assert.equal((await list.json()).result.tools.length, ALL_TOOLS.length, "token manual melihat semua alat, termasuk alat tulis");
  const unknown = await mcp(fake, HOST_A, "lllmcp_tidak-dikenal", rpc("tools/list"));
  assert.equal(unknown.status, 401);
  assert.equal(unknown.headers.get("www-authenticate"), 'Bearer realm="lll-admin"');
  fake.tables.admin_mcp_tokens[0].revoked_at = new Date().toISOString();
  assert.equal((await mcp(fake, HOST_A, token, rpc("ping"))).status, 401);
  fake.tables.admin_mcp_tokens[0].revoked_at = null;
  fake.tables.profiles.find((p: { id: string }) => p.id === ADMIN).role = "user";
  assert.equal((await mcp(fake, HOST_A, token, rpc("ping"))).status, 403);
  // tanpa token / token asing / lllat_ tak dikenal -> 401 dengan metadata OAuth
  for (const t of [null, "sembarang", "lllat_tidak-dikenal"]) {
    const r = await mcp(fake, HOST_A, t, rpc("ping"));
    assert.equal(r.status, 401);
    assert.match(r.headers.get("www-authenticate")!, /resource_metadata=/);
  }
  const bad = await mcp(fake, "evil.example", null, rpc("ping"));
  assert.equal(bad.status, 401);
  assert.equal(bad.headers.get("www-authenticate"), 'Bearer realm="lll-admin"', "host asing tidak diberi metadata");
});

// ---- B13 batas laju
await test("B13 batas laju register dan token mengembalikan 429", async () => {
  const fake = world();
  let last = 0;
  for (let i = 0; i < 11; i++) last = (await oh.handleRegister(req(HOST_A, "/api/oauth/register", { json: { redirect_uris: [REDIRECT] }, headers: { "x-forwarded-for": "9.9.9.9" } }), fake.client)).status;
  assert.equal(last, 429);
  let tl = 0;
  for (let i = 0; i < 31; i++) tl = (await oh.handleToken(req(HOST_A, "/api/oauth/token", { form: { grant_type: "refresh_token", refresh_token: "lllrt_x" }, headers: { "x-forwarded-for": "8.8.8.8" } }), fake.client)).status;
  assert.equal(tl, 429);
});

// ---- register: validasi
await test("register: klien rahasia, redirect_uri buruk, terlalu banyak URI, nama dipotong 80 karakter", async () => {
  const fake = world();
  const post = (json: unknown) => oh.handleRegister(req(HOST_A, "/api/oauth/register", { json }), fake.client);
  assert.equal((await post({ redirect_uris: [REDIRECT], token_endpoint_auth_method: "client_secret_basic" })).status, 400);
  assert.equal((await post({ redirect_uris: ["http://evil.example/cb"] })).status, 400);
  assert.equal((await post({ redirect_uris: ["https://a.example/cb#x"] })).status, 400);
  assert.equal((await post({ redirect_uris: [] })).status, 400);
  assert.equal((await post({ redirect_uris: Array.from({ length: 6 }, (_, i) => `https://a${i}.example/cb`) })).status, 400);
  assert.equal((await post({})).status, 400);
  assert.equal((await post([1, 2])).status, 400);
  const res = await post({ client_name: "N".repeat(200), redirect_uris: ["https://claude.ai/cb"], grant_types: ["authorization_code"] });
  assert.equal(res.status, 201);
  assert.equal((await res.json()).client_name.length, 80);
  assert.equal(fake.tables.mcp_oauth_clients[0].client_name.length, 80);
  const bad = await oh.handleRegister(new Request(`https://${HOST_A}/api/oauth/register`, { method: "POST", headers: { "x-forwarded-host": HOST_A, "content-type": "application/json" }, body: "{bukan json" }), fake.client);
  assert.equal(bad.status, 400);
  assert.equal(oh.handleOptions().status, 204);
});

// ---- token endpoint: input buruk
await test("token endpoint: grant_type tak dikenal, parameter hilang, refresh asing", async () => {
  const fake = world();
  assert.equal((await (await tokenReq(fake, HOST_A, { grant_type: "client_credentials" })).json()).error, "unsupported_grant_type");
  assert.equal((await (await tokenReq(fake, HOST_A, { grant_type: "authorization_code" })).json()).error, "invalid_request");
  assert.equal((await (await tokenReq(fake, HOST_A, { grant_type: "refresh_token", refresh_token: "lllat_bukan-refresh" })).json()).error, "invalid_grant");
  assert.equal((await (await tokenReq(fake, HOST_A, { grant_type: "authorization_code", code: "x", code_verifier: "y", client_id: "z", redirect_uri: REDIRECT })).json()).error, "invalid_grant");
  const noStore = await tokenReq(fake, HOST_A, { grant_type: "client_credentials" });
  assert.equal(noStore.headers.get("cache-control"), "no-store");
  assert.equal(noStore.headers.get("access-control-allow-origin"), "*");
});

// ---- pembersihan oportunistik
await test("pembersihan: kode kedaluwarsa dan token kedaluwarsa > 7 hari dihapus saat token endpoint dipanggil", async () => {
  const fake = world();
  const old = new Date(Date.now() - 8 * 86_400_000).toISOString();
  fake.tables.mcp_oauth_codes.push({ code_hash: "a".repeat(64), grant_id: "g", code_challenge: "c", redirect_uri: REDIRECT, resource: "r", expires_at: old, used_at: null });
  fake.tables.mcp_oauth_tokens.push({ token_hash: "b".repeat(64), grant_id: "g", kind: "access", expires_at: old, used_at: null, revoked_at: null });
  fake.tables.mcp_oauth_tokens.push({ token_hash: "c".repeat(64), grant_id: "g", kind: "access", expires_at: new Date(Date.now() - 3600_000).toISOString(), used_at: null, revoked_at: null });
  await fullFlow(fake);
  assert.ok(!fake.tables.mcp_oauth_codes.some((c: { code_hash: string }) => c.code_hash === "a".repeat(64)));
  assert.ok(!fake.tables.mcp_oauth_tokens.some((t: { token_hash: string }) => t.token_hash === "b".repeat(64)));
  assert.ok(fake.tables.mcp_oauth_tokens.some((t: { token_hash: string }) => t.token_hash === "c".repeat(64)), "token kedaluwarsa < 7 hari dibiarkan");
});

// ---- B14 audit dan log
await test("B14 audit memakai grant_id dan tidak ada token, kode, atau cookie di audit maupun log", async () => {
  const fake = world();
  const { tokens, a } = await fullFlow(fake);
  const code = codeFrom(a.view.to).code;
  const writeName = ALL_TOOLS.find((t: { write: boolean }) => t.write).name;
  await mcp(fake, HOST_A, tokens.access_token, rpc("tools/call", { name: writeName, arguments: { access_token: tokens.access_token } }));
  await mcp(fake, HOST_A, tokens.access_token, rpc("tools/call", { name: "tidak_ada", arguments: {} }));
  await mcp(fake, HOST_A, tokens.access_token, rpc("tools/list"));
  assert.ok(fake.tables.admin_mcp_audit.length >= 1);
  assert.ok(fake.tables.admin_mcp_audit.every((r: { grant_id?: string }) => r.grant_id), "baris OAuth punya grant_id");
  assert.ok(fake.tables.admin_mcp_audit.every((r: { token_id?: string }) => !r.token_id));
  const haystack = JSON.stringify([fake.tables.admin_mcp_audit, fake.tables.admin_audit_log, logged]);
  for (const secret of [tokens.access_token, tokens.refresh_token, code, a.v, "lllat_", "lllrt_"]) {
    assert.ok(!haystack.includes(secret), `rahasia ${String(secret).slice(0, 8)}… tidak boleh muncul`);
  }
  // hanya hash yang disimpan
  const stored = JSON.stringify([fake.tables.mcp_oauth_tokens, fake.tables.mcp_oauth_codes, fake.tables.mcp_oauth_clients]);
  assert.ok(!stored.includes(tokens.access_token) && !stored.includes(tokens.refresh_token) && !stored.includes(code));
  assert.ok(fake.tables.mcp_oauth_tokens.every((t: { token_hash: string }) => /^[0-9a-f]{64}$/.test(t.token_hash)));
});

// ---- authorize memakai ulang grant
await test("authorize ulang oleh admin yang sama untuk klien yang sama memperbarui grant, bukan menambah baris", async () => {
  const fake = world();
  const clientId = await registerClient(fake);
  await authorize(fake, clientId, { scope: "mcp:read mcp:write" });
  await authorize(fake, clientId, { scope: "mcp:read" });
  assert.equal(fake.tables.mcp_oauth_grants.length, 1);
  assert.deepEqual(fake.tables.mcp_oauth_grants[0].scopes, ["mcp:read"]);
  assert.equal(fake.tables.mcp_oauth_codes.length, 2);
});

console.log(`\n${passed} uji lulus`);
