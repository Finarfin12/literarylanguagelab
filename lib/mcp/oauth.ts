// lib/mcp/oauth.ts
// Inti murni OAuth 2.1 untuk MCP admin (spek docs/v6/21, O1): token/kode, PKCE S256, validasi redirect_uri, scope,
// issuer/resource dari origin, metadata (RFC 9728 dan RFC 8414), header WWW-Authenticate, dan validator `next` untuk login.
// Tanpa DB dan tanpa HTTP: dipakai oleh lib/mcp/oauth-core.ts dan route, serta diuji langsung (tests/mcp-oauth.test.mts).
// Token bersifat opaque: yang disimpan hanya hash SHA-256 (sama seperti lib/mcp/auth.ts). Tanpa dependensi dan tanpa env var baru.

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/** Kill switch: bila false, endpoint OAuth dan metadata menjawab 404 dan /api/mcp hanya menerima token manual `lllmcp_`. */
export const MCP_OAUTH_ENABLED = true;

export const ACCESS_PREFIX = "lllat_";
export const REFRESH_PREFIX = "lllrt_";
export const SCOPES = ["mcp:read", "mcp:write"] as const;
export type McpScope = (typeof SCOPES)[number];

export const CODE_TTL_SECONDS = 60;
export const ACCESS_TTL_SECONDS = 3600;
export const REFRESH_TTL_DAYS = 30;
export const MAX_REDIRECT_URIS = 5;
export const CLIENT_NAME_MAX = 80;
export const RATE_LIMITS = { register: 10, token: 30, authorizePerUser: 20 } as const;

// ---------------------------------------------------------------- token, kode, hash
const rand = (bytes: number) => randomBytes(bytes).toString("base64url");
export const generateAccessToken = () => ACCESS_PREFIX + rand(32);
export const generateRefreshToken = () => REFRESH_PREFIX + rand(32);
export const generateAuthCode = () => rand(32);
export const generateClientId = () => "lllc_" + rand(16);
export const hashSecret = (value: string) => createHash("sha256").update(value).digest("hex");

/** Ambil token akses OAuth dari "Authorization: Bearer lllat_…"; null bila bukan token OAuth. */
export function parseOAuthBearer(header: string | null | undefined): string | null {
  const m = /^Bearer\s+(\S+)$/i.exec(header || "");
  if (!m || !m[1].startsWith(ACCESS_PREFIX) || m[1].length > 200) return null;
  return m[1];
}

/** Bearer apa pun (untuk membedakan "tidak ada token" dari "token asing"). */
export function bearerValue(header: string | null | undefined): string | null {
  const m = /^Bearer\s+(\S+)$/i.exec(header || "");
  return m && m[1].length <= 400 ? m[1] : null;
}

// ---------------------------------------------------------------- PKCE
const VERIFIER = /^[A-Za-z0-9\-._~]{43,128}$/;
const CHALLENGE = /^[A-Za-z0-9_-]{43}$/;

export const isValidCodeChallenge = (challenge: unknown): challenge is string => typeof challenge === "string" && CHALLENGE.test(challenge);

/** PKCE S256: BASE64URL(SHA256(verifier)) harus sama dengan challenge. Metode lain (termasuk `plain`) ditolak. */
export function verifyPkce(verifier: unknown, challenge: unknown, method: unknown = "S256"): boolean {
  if (method !== "S256") return false;
  if (typeof verifier !== "string" || !VERIFIER.test(verifier)) return false;
  if (!isValidCodeChallenge(challenge)) return false;
  const computed = Buffer.from(createHash("sha256").update(verifier).digest("base64url"));
  const given = Buffer.from(challenge);
  return computed.length === given.length && timingSafeEqual(computed, given);
}

// ---------------------------------------------------------------- redirect_uri
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

function parseUri(uri: unknown): URL | null {
  if (typeof uri !== "string" || uri.length === 0 || uri.length > 2000) return null;
  try {
    return new URL(uri);
  } catch {
    return null;
  }
}

export type UriCheck = { ok: true } | { ok: false; reason: string };

/** Aturan arsitektur: https apa saja, atau http loopback (localhost, 127.0.0.1, [::1]). Tanpa fragment dan tanpa kredensial. */
export function validateRedirectUri(uri: unknown): UriCheck {
  const u = parseUri(uri);
  if (!u) return { ok: false, reason: "redirect_uri is not a valid absolute URL." };
  if (u.hash || (typeof uri === "string" && uri.includes("#"))) return { ok: false, reason: "redirect_uri must not contain a fragment." };
  if (u.username || u.password) return { ok: false, reason: "redirect_uri must not contain credentials." };
  if (u.protocol === "https:") return u.hostname ? { ok: true } : { ok: false, reason: "redirect_uri has no host." };
  if (u.protocol === "http:") {
    return LOOPBACK_HOSTS.has(u.hostname) ? { ok: true } : { ok: false, reason: "http redirect_uri is allowed only for localhost, 127.0.0.1 or [::1]." };
  }
  return { ok: false, reason: "redirect_uri must use https (or http on loopback)." };
}

/** Cocok persis dengan salah satu yang didaftarkan; untuk loopback port boleh berbeda (RFC 8252), path dan query harus sama. */
export function redirectUriMatches(registered: readonly string[], candidate: unknown): boolean {
  const c = parseUri(candidate);
  if (!c || typeof candidate !== "string") return false;
  return registered.some((r) => {
    if (r === candidate) return true;
    const ru = parseUri(r);
    if (!ru || ru.protocol !== "http:" || c.protocol !== "http:") return false;
    if (!LOOPBACK_HOSTS.has(ru.hostname) || ru.hostname !== c.hostname) return false;
    return ru.pathname === c.pathname && ru.search === c.search;
  });
}

// ---------------------------------------------------------------- scope
export type ScopeResult = { ok: true; scopes: McpScope[] } | { ok: false; error: "invalid_scope"; description: string };

/** Kosong → read+write. Tak dikenal → invalid_scope. Urutan dan duplikat dinormalisasi; mcp:write mengandung mcp:read. */
export function parseScope(raw: unknown): ScopeResult {
  if (raw === undefined || raw === null || (typeof raw === "string" && raw.trim() === "")) return { ok: true, scopes: [...SCOPES] };
  if (typeof raw !== "string") return { ok: false, error: "invalid_scope", description: "scope must be a space-separated string." };
  const asked = raw.trim().split(/\s+/);
  const unknown = asked.filter((s) => !(SCOPES as readonly string[]).includes(s));
  if (unknown.length > 0) return { ok: false, error: "invalid_scope", description: `Unknown scope: ${unknown.slice(0, 3).join(" ")}` };
  const set = new Set(asked as McpScope[]);
  if (set.has("mcp:write")) set.add("mcp:read");
  return { ok: true, scopes: SCOPES.filter((s) => set.has(s)) };
}

export const scopeString = (scopes: readonly string[]) => SCOPES.filter((s) => scopes.includes(s)).join(" ");
export const canWrite = (scopes: readonly string[] | null | undefined) => !!scopes && scopes.includes("mcp:write");

// ---------------------------------------------------------------- issuer / resource dari origin
const PRODUCTION_HOST = "www.literarylanguagelab.my.id";
const PREVIEW_HOST = /^literarylanguagelab(-[a-z0-9]+)*-finarfin12s-projects\.vercel\.app$/;

export interface OriginInfo {
  origin: string;
  issuer: string;
  resource: string;
  host: string;
}

/** Host yang boleh menerbitkan token: produksi, Preview Vercel proyek ini, dan localhost. */
export function normalizeHost(rawHost: string | null | undefined): { host: string; local: boolean } | null {
  const first = (rawHost || "").split(",")[0].trim().toLowerCase();
  if (!first) return null;
  const m = /^(\[[0-9a-f:]+\]|[a-z0-9.-]+)(?::(\d{1,5}))?$/.exec(first);
  if (!m) return null;
  const name = m[1];
  const port = m[2];
  if (LOOPBACK_HOSTS.has(name)) return { host: port ? `${name}:${port}` : name, local: true };
  if (port && port !== "443") return null;
  if (name === "literarylanguagelab.my.id" || name === PRODUCTION_HOST) return { host: PRODUCTION_HOST, local: false };
  if (name === "literarylanguagelab.vercel.app" || PREVIEW_HOST.test(name)) return { host: name, local: false };
  return null;
}

/** Origin dari header permintaan (x-forwarded-host/x-forwarded-proto lebih dulu, lalu host). Host asing → null. */
export function deriveOrigin(headers: { host?: string | null; forwardedHost?: string | null; forwardedProto?: string | null }): OriginInfo | null {
  const n = normalizeHost(headers.forwardedHost || headers.host);
  if (!n) return null;
  const proto = n.local ? (headers.forwardedProto?.split(",")[0].trim() === "https" ? "https" : "http") : "https";
  const origin = `${proto}://${n.host}`;
  return { origin, issuer: origin, resource: `${origin}/api/mcp`, host: n.host };
}

// ---------------------------------------------------------------- metadata dan header
export function buildProtectedResourceMetadata(info: OriginInfo) {
  return {
    resource: info.resource,
    authorization_servers: [info.issuer],
    scopes_supported: [...SCOPES],
    bearer_methods_supported: ["header"],
    resource_name: "Literary Language Lab admin MCP",
  };
}

export function buildAuthorizationServerMetadata(info: OriginInfo) {
  return {
    issuer: info.issuer,
    authorization_endpoint: `${info.origin}/oauth/authorize`,
    token_endpoint: `${info.origin}/api/oauth/token`,
    registration_endpoint: `${info.origin}/api/oauth/register`,
    revocation_endpoint: `${info.origin}/api/oauth/revoke`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
    scopes_supported: [...SCOPES],
    authorization_response_iss_parameter_supported: true,
  };
}

/** Header 401 untuk /api/mcp: menunjuk metadata supaya klien bisa menemukan server otorisasi. */
export function buildWwwAuthenticate(info: OriginInfo, error?: "invalid_token") {
  const parts = [`resource_metadata="${info.origin}/.well-known/oauth-protected-resource/api/mcp"`, `scope="${SCOPES.join(" ")}"`];
  if (error) parts.unshift(`error="${error}"`);
  return `Bearer ${parts.join(", ")}`;
}

// ---------------------------------------------------------------- next untuk login
/** Hanya path relatif milik situs: diawali "/" dan bukan "//", tanpa backslash atau karakter kontrol. */
export function safeNext(next: unknown): string | null {
  if (typeof next !== "string" || next.length === 0 || next.length > 2000) return null;
  if (!next.startsWith("/") || next.startsWith("//")) return null;
  if (/[\\\u0000-\u001f\u007f]/.test(next)) return null;
  return next;
}

/** Waktu ISO `seconds` detik dari `now`. */
export const isoIn = (seconds: number, now = new Date()) => new Date(now.getTime() + seconds * 1000).toISOString();
