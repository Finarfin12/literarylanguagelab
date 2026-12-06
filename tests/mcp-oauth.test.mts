// Uji unit inti OAuth MCP (spek docs/v6/21, bagian A): PKCE, redirect_uri, scope, issuer/resource, next login, metadata, header 401.
//   node --experimental-transform-types --no-warnings tests/mcp-oauth.test.mts <path-repo>
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { setup } from "./helpers/setup.mts";

const { load } = await setup(process.argv[2]);
const o = await load("lib/mcp/oauth.ts");

let passed = 0;
async function test(name: string, fn: () => void | Promise<void>) {
  await fn();
  passed++;
  console.log(`ok - ${name}`);
}
const challengeOf = (v: string) => createHash("sha256").update(v).digest("base64url");
const VERIFIER = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"; // contoh dari RFC 7636
const CHALLENGE = "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM";

// ---- A1 PKCE
await test("PKCE: contoh RFC 7636 lulus; verifier salah, kosong, atau metode plain ditolak", () => {
  assert.equal(challengeOf(VERIFIER), CHALLENGE);
  assert.equal(o.verifyPkce(VERIFIER, CHALLENGE, "S256"), true);
  assert.equal(o.verifyPkce(VERIFIER + "x", CHALLENGE, "S256"), false);
  assert.equal(o.verifyPkce("", CHALLENGE, "S256"), false);
  assert.equal(o.verifyPkce(undefined, CHALLENGE, "S256"), false);
  assert.equal(o.verifyPkce(VERIFIER, CHALLENGE, "plain"), false);
  assert.equal(o.verifyPkce(CHALLENGE, CHALLENGE, "plain"), false);
  assert.equal(o.verifyPkce("short", challengeOf("short"), "S256"), false, "verifier < 43 karakter ditolak");
  assert.equal(o.verifyPkce(VERIFIER, "bukan-challenge", "S256"), false);
});

// ---- A2 redirect_uri
await test("redirect_uri: https lulus; http non-loopback, fragment, skema lain, kredensial ditolak", () => {
  assert.equal(o.validateRedirectUri("https://claude.ai/api/mcp/auth_callback").ok, true);
  assert.equal(o.validateRedirectUri("http://localhost:33418/callback").ok, true);
  assert.equal(o.validateRedirectUri("http://127.0.0.1:8080/cb").ok, true);
  assert.equal(o.validateRedirectUri("http://[::1]:5000/cb").ok, true);
  assert.equal(o.validateRedirectUri("http://evil.example/cb").ok, false);
  assert.equal(o.validateRedirectUri("https://app.example/cb#frag").ok, false);
  assert.equal(o.validateRedirectUri("https://app.example/cb#").ok, false);
  assert.equal(o.validateRedirectUri("javascript:alert(1)").ok, false);
  assert.equal(o.validateRedirectUri("myapp://callback").ok, false);
  assert.equal(o.validateRedirectUri("https://user:pw@app.example/cb").ok, false);
  assert.equal(o.validateRedirectUri("/relative").ok, false);
  assert.equal(o.validateRedirectUri("").ok, false);
  assert.equal(o.validateRedirectUri(42).ok, false);
});
await test("redirect_uri cocok: persis; loopback beda port lulus, beda path atau host ditolak", () => {
  const reg = ["https://claude.ai/cb", "http://localhost:3000/callback", "http://127.0.0.1/auth"];
  assert.equal(o.redirectUriMatches(reg, "https://claude.ai/cb"), true);
  assert.equal(o.redirectUriMatches(reg, "https://claude.ai/cb2"), false);
  assert.equal(o.redirectUriMatches(reg, "https://claude.ai/cb?x=1"), false);
  assert.equal(o.redirectUriMatches(reg, "http://localhost:54321/callback"), true);
  assert.equal(o.redirectUriMatches(reg, "http://localhost:54321/other"), false);
  assert.equal(o.redirectUriMatches(reg, "http://127.0.0.1:9999/auth"), true);
  assert.equal(o.redirectUriMatches(reg, "http://localhost:1/auth"), false);
  assert.equal(o.redirectUriMatches(reg, "https://evil.example/cb"), false);
  assert.equal(o.redirectUriMatches(reg, "https://localhost:3000/callback"), false, "https tidak mengikuti aturan port loopback");
  assert.equal(o.redirectUriMatches([], "https://claude.ai/cb"), false);
});

// ---- A3 scope
await test("scope: kosong -> read+write; tak dikenal -> invalid_scope; urutan dan duplikat dinormalisasi", () => {
  assert.deepEqual(o.parseScope(undefined).scopes, ["mcp:read", "mcp:write"]);
  assert.deepEqual(o.parseScope("").scopes, ["mcp:read", "mcp:write"]);
  assert.deepEqual(o.parseScope("   ").scopes, ["mcp:read", "mcp:write"]);
  const bad = o.parseScope("mcp:read admin");
  assert.equal(bad.ok, false);
  assert.equal(bad.error, "invalid_scope");
  assert.deepEqual(o.parseScope("mcp:write mcp:read mcp:read").scopes, ["mcp:read", "mcp:write"]);
  assert.deepEqual(o.parseScope("mcp:read").scopes, ["mcp:read"]);
  assert.deepEqual(o.parseScope("mcp:write").scopes, ["mcp:read", "mcp:write"], "write mengandung read");
  assert.equal(o.parseScope(5).ok, false);
  assert.equal(o.canWrite(["mcp:read"]), false);
  assert.equal(o.canWrite(["mcp:read", "mcp:write"]), true);
  assert.equal(o.scopeString(["mcp:write", "mcp:read"]), "mcp:read mcp:write");
});

// ---- A4 issuer / resource
await test("origin: host izin lulus; host asing ditolak; tanpa www dinormalisasi; localhost; Preview proyek ini", () => {
  const prod = o.deriveOrigin({ host: "www.literarylanguagelab.my.id", forwardedProto: "https" });
  assert.equal(prod.origin, "https://www.literarylanguagelab.my.id");
  assert.equal(prod.issuer, "https://www.literarylanguagelab.my.id");
  assert.equal(prod.resource, "https://www.literarylanguagelab.my.id/api/mcp");
  assert.equal(o.deriveOrigin({ host: "literarylanguagelab.my.id" }).origin, "https://www.literarylanguagelab.my.id");
  assert.equal(o.deriveOrigin({ host: "internal", forwardedHost: "www.literarylanguagelab.my.id" }).origin, "https://www.literarylanguagelab.my.id");
  assert.equal(o.deriveOrigin({ host: "evil.example" }), null);
  assert.equal(o.deriveOrigin({ host: "literarylanguagelab.my.id.evil.example" }), null);
  assert.equal(o.deriveOrigin({ host: "evil.example", forwardedHost: "www.literarylanguagelab.my.id.attacker.io" }), null);
  assert.equal(o.deriveOrigin({ host: "www.literarylanguagelab.my.id:8443" }), null, "port selain 443 ditolak untuk host publik");
  assert.equal(o.deriveOrigin({ host: "localhost:3000" }).origin, "http://localhost:3000");
  assert.equal(o.deriveOrigin({ host: "127.0.0.1:3217" }).origin, "http://127.0.0.1:3217");
  assert.equal(o.deriveOrigin({ host: "literarylanguagelab-git-v6-mcp-oauth-finarfin12s-projects.vercel.app" }).origin, "https://literarylanguagelab-git-v6-mcp-oauth-finarfin12s-projects.vercel.app");
  assert.equal(o.deriveOrigin({ host: "literarylanguagelab-abc123-finarfin12s-projects.vercel.app" }).resource, "https://literarylanguagelab-abc123-finarfin12s-projects.vercel.app/api/mcp");
  assert.equal(o.deriveOrigin({ host: "other-finarfin12s-projects.vercel.app" }), null, "proyek Vercel lain ditolak");
  assert.equal(o.deriveOrigin({ host: "literarylanguagelab-x-someoneelse.vercel.app" }), null);
  assert.equal(o.deriveOrigin({ host: "" }), null);
  assert.equal(o.deriveOrigin({}), null);
});

// ---- A5 next login
await test("next login: path authorize lulus; //evil, https://evil, /\\evil, kontrol ditolak", () => {
  assert.equal(o.safeNext("/oauth/authorize?client_id=a&state=b"), "/oauth/authorize?client_id=a&state=b");
  assert.equal(o.safeNext("/dashboard"), "/dashboard");
  for (const bad of ["//evil.example", "https://evil.example", "http://evil", "/\\evil.example", "\\\\evil", "/a\\b", "javascript:alert(1)", "", "evil", "/ok\nSet-Cookie: x=1", `/${"a".repeat(2100)}`, null, undefined, 5]) {
    assert.equal(o.safeNext(bad as never), null, `harus ditolak: ${String(bad).slice(0, 30)}`);
  }
});

// ---- A6 metadata
await test("metadata PRM dan ASM: semua field wajib dan URL absolut yang benar", () => {
  const info = o.deriveOrigin({ host: "www.literarylanguagelab.my.id" });
  const prm = o.buildProtectedResourceMetadata(info);
  assert.equal(prm.resource, "https://www.literarylanguagelab.my.id/api/mcp");
  assert.deepEqual(prm.authorization_servers, ["https://www.literarylanguagelab.my.id"]);
  assert.deepEqual(prm.scopes_supported, ["mcp:read", "mcp:write"]);
  assert.deepEqual(prm.bearer_methods_supported, ["header"]);
  const asm = o.buildAuthorizationServerMetadata(info);
  assert.equal(asm.issuer, "https://www.literarylanguagelab.my.id");
  assert.equal(asm.authorization_endpoint, "https://www.literarylanguagelab.my.id/oauth/authorize");
  assert.equal(asm.token_endpoint, "https://www.literarylanguagelab.my.id/api/oauth/token");
  assert.equal(asm.registration_endpoint, "https://www.literarylanguagelab.my.id/api/oauth/register");
  assert.equal(asm.revocation_endpoint, "https://www.literarylanguagelab.my.id/api/oauth/revoke");
  assert.deepEqual(asm.response_types_supported, ["code"]);
  assert.deepEqual(asm.grant_types_supported, ["authorization_code", "refresh_token"]);
  assert.deepEqual(asm.code_challenge_methods_supported, ["S256"]);
  assert.deepEqual(asm.token_endpoint_auth_methods_supported, ["none"]);
  assert.deepEqual(asm.scopes_supported, ["mcp:read", "mcp:write"]);
  for (const key of ["authorization_endpoint", "token_endpoint", "registration_endpoint", "revocation_endpoint"]) assert.ok(new URL((asm as Record<string, string>)[key]).protocol === "https:");
});
await test("header WWW-Authenticate menunjuk metadata path /api/mcp dan scope", () => {
  const info = o.deriveOrigin({ host: "www.literarylanguagelab.my.id" });
  assert.equal(o.buildWwwAuthenticate(info), 'Bearer resource_metadata="https://www.literarylanguagelab.my.id/.well-known/oauth-protected-resource/api/mcp", scope="mcp:read mcp:write"');
  assert.match(o.buildWwwAuthenticate(info, "invalid_token"), /^Bearer error="invalid_token", resource_metadata=/);
});

// ---- token dan kode
await test("token/kode: prefix, entropi, hash 64 hex, parser Bearer", () => {
  const at = o.generateAccessToken();
  const rt = o.generateRefreshToken();
  assert.ok(at.startsWith("lllat_") && rt.startsWith("lllrt_"));
  assert.ok(at.length >= 43 && o.generateAuthCode().length >= 43);
  assert.notEqual(o.generateAccessToken(), at);
  assert.match(o.hashSecret(at), /^[0-9a-f]{64}$/);
  assert.equal(o.parseOAuthBearer(`Bearer ${at}`), at);
  assert.equal(o.parseOAuthBearer("Bearer lllmcp_abc"), null);
  assert.equal(o.parseOAuthBearer("Basic xxx"), null);
  assert.equal(o.parseOAuthBearer(null), null);
  assert.ok(o.generateClientId().startsWith("lllc_"));
  assert.equal(o.bearerValue("Bearer anything"), "anything");
  assert.equal(o.bearerValue("nothing"), null);
});

console.log(`\n${passed} uji lulus`);
