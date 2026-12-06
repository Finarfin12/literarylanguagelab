// lib/mcp/oauth-core.ts
// Logika OAuth MCP yang menyentuh DB (spek docs/v6/21, O3). Menerima klien Supabase (service role) sebagai argumen dan mengembalikan
// hasil polos { status, body, headers }, sehingga route hanyalah pembungkus tipis dan seluruh alur diuji dengan Supabase palsu.
// Tidak pernah mencatat token, kode, atau cookie ke log maupun audit.

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ACCESS_PREFIX, ACCESS_TTL_SECONDS, canWrite, CLIENT_NAME_MAX, CODE_TTL_SECONDS, generateAccessToken, generateAuthCode, generateClientId, generateRefreshToken,
  hashSecret, isoIn, isValidCodeChallenge, MAX_REDIRECT_URIS, parseScope, REFRESH_PREFIX, REFRESH_TTL_DAYS, redirectUriMatches, scopeString, validateRedirectUri, verifyPkce,
  type McpScope, type OriginInfo,
} from "./oauth";

export interface CoreResult {
  status: number;
  body: Record<string, unknown>;
  headers?: Record<string, string>;
}
const NO_STORE = { "Cache-Control": "no-store", Pragma: "no-cache" };
const oauthError = (status: number, error: string, description: string): CoreResult => ({ status, body: { error, error_description: description }, headers: NO_STORE });

// ---------------------------------------------------------------- pendaftaran klien (RFC 7591, klien publik)
export async function registerClient(supabase: SupabaseClient, body: unknown): Promise<CoreResult> {
  if (!body || typeof body !== "object" || Array.isArray(body)) return oauthError(400, "invalid_client_metadata", "Body must be a JSON object.");
  const b = body as Record<string, unknown>;
  const uris = b.redirect_uris;
  if (!Array.isArray(uris) || uris.length < 1 || uris.length > MAX_REDIRECT_URIS) {
    return oauthError(400, "invalid_redirect_uri", `redirect_uris must contain 1 to ${MAX_REDIRECT_URIS} URLs.`);
  }
  for (const u of uris) {
    const check = validateRedirectUri(u);
    if (!check.ok) return oauthError(400, "invalid_redirect_uri", check.reason);
  }
  const method = b.token_endpoint_auth_method;
  if (method !== undefined && method !== "none") return oauthError(400, "invalid_client_metadata", "Only public clients are supported: token_endpoint_auth_method must be \"none\".");
  const grants = b.grant_types;
  if (grants !== undefined && (!Array.isArray(grants) || grants.some((g) => g !== "authorization_code" && g !== "refresh_token") || !grants.includes("authorization_code"))) {
    return oauthError(400, "invalid_client_metadata", "grant_types must include authorization_code and may include refresh_token.");
  }
  const rawName = typeof b.client_name === "string" ? b.client_name.replace(/[\u0000-\u001f\u007f]/g, " ").trim() : "";
  const clientName = (rawName || "Aplikasi AI").slice(0, CLIENT_NAME_MAX);
  const clientId = generateClientId();
  const { error } = await supabase.from("mcp_oauth_clients").insert({ client_id: clientId, client_name: clientName, redirect_uris: uris as string[] });
  if (error) return oauthError(503, "temporarily_unavailable", "Client registration is not available yet: apply migration 0034_mcp_oauth.sql.");
  return {
    status: 201,
    headers: NO_STORE,
    body: {
      client_id: clientId,
      client_name: clientName,
      redirect_uris: uris,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
      client_id_issued_at: Math.floor(Date.now() / 1000),
    },
  };
}

// ---------------------------------------------------------------- authorize
export interface ClientRow {
  id: string;
  client_id: string;
  client_name: string;
  redirect_uris: string[];
}
async function loadClient(supabase: SupabaseClient, clientId: unknown): Promise<ClientRow | null> {
  if (typeof clientId !== "string" || clientId.length === 0 || clientId.length > 200) return null;
  const { data } = await supabase.from("mcp_oauth_clients").select("id, client_id, client_name, redirect_uris").eq("client_id", clientId).maybeSingle();
  return (data as ClientRow | null) ?? null;
}

export interface AuthorizeParams {
  response_type?: string;
  client_id?: string;
  redirect_uri?: string;
  scope?: string;
  state?: string;
  code_challenge?: string;
  code_challenge_method?: string;
  resource?: string;
}
export type AuthorizeCheck =
  | { type: "page-error"; message: string }
  | { type: "redirect-error"; redirectUri: string; error: string; description: string; state?: string }
  | { type: "ok"; client: ClientRow; redirectUri: string; state?: string; scopes: McpScope[]; codeChallenge: string; resource: string };

/** Validasi parameter authorize. client_id/redirect_uri salah → halaman galat (tanpa redirect); galat lain → redirect dengan error. */
export async function checkAuthorizeRequest(supabase: SupabaseClient, p: AuthorizeParams, info: OriginInfo): Promise<AuthorizeCheck> {
  const client = await loadClient(supabase, p.client_id);
  if (!client) return { type: "page-error", message: "Aplikasi ini tidak dikenal. Daftarkan ulang dari aplikasi AI Anda." };
  if (typeof p.redirect_uri !== "string" || !validateRedirectUri(p.redirect_uri).ok || !redirectUriMatches(client.redirect_uris, p.redirect_uri)) {
    return { type: "page-error", message: "Alamat kembali aplikasi tidak cocok dengan yang didaftarkan." };
  }
  const redirectUri = p.redirect_uri;
  const state = typeof p.state === "string" ? p.state.slice(0, 500) : undefined;
  const fail = (error: string, description: string): AuthorizeCheck => ({ type: "redirect-error", redirectUri, error, description, state });
  if (p.response_type !== "code") return fail("unsupported_response_type", "response_type must be \"code\".");
  if (!isValidCodeChallenge(p.code_challenge) || p.code_challenge_method !== "S256") return fail("invalid_request", "PKCE with code_challenge_method=S256 is required.");
  const scope = parseScope(p.scope);
  if (!scope.ok) return fail("invalid_scope", scope.description);
  if (p.resource !== undefined && p.resource !== "" && p.resource !== info.resource) return fail("invalid_target", "resource does not match this server.");
  return { type: "ok", client, redirectUri, state, scopes: scope.scopes, codeChallenge: p.code_challenge, resource: info.resource };
}

/** URL tujuan setelah Izinkan/Tolak: query ditambahkan ke redirect_uri yang sudah divalidasi. */
export function buildRedirect(redirectUri: string, params: Record<string, string | undefined>): string {
  const u = new URL(redirectUri);
  for (const [k, v] of Object.entries(params)) if (v !== undefined) u.searchParams.set(k, v);
  return u.toString();
}

/** Izinkan: buat (atau perbarui) grant lalu terbitkan kode sekali pakai. Kembalikan URL redirect berisi code, state, iss. */
export async function approveAuthorization(
  supabase: SupabaseClient,
  check: Extract<AuthorizeCheck, { type: "ok" }>,
  userId: string,
  scopes: McpScope[],
  info: OriginInfo,
): Promise<{ ok: true; redirectTo: string } | { ok: false; message: string }> {
  const scopeList = scopes.length > 0 ? scopes : (["mcp:read"] as McpScope[]);
  const { data: existing } = await supabase
    .from("mcp_oauth_grants")
    .select("id")
    .eq("user_id", userId)
    .eq("client_id", check.client.id)
    .eq("resource", check.resource)
    .is("revoked_at", null)
    .maybeSingle();
  let grantId: string | null = existing ? (existing as { id: string }).id : null;
  if (grantId) {
    await supabase.from("mcp_oauth_grants").update({ scopes: scopeList }).eq("id", grantId);
  } else {
    const { data, error } = await supabase
      .from("mcp_oauth_grants")
      .insert({ user_id: userId, client_id: check.client.id, scopes: scopeList, resource: check.resource })
      .select("id")
      .single();
    if (error || !data) return { ok: false, message: "Izin belum bisa disimpan. Pastikan migrasi 0034_mcp_oauth.sql sudah dijalankan." };
    grantId = (data as { id: string }).id;
  }
  const code = generateAuthCode();
  const { error: codeError } = await supabase.from("mcp_oauth_codes").insert({
    code_hash: hashSecret(code),
    grant_id: grantId,
    code_challenge: check.codeChallenge,
    redirect_uri: check.redirectUri,
    resource: check.resource,
    expires_at: isoIn(CODE_TTL_SECONDS),
  });
  if (codeError) return { ok: false, message: "Kode otorisasi belum bisa dibuat." };
  return { ok: true, redirectTo: buildRedirect(check.redirectUri, { code, state: check.state, iss: info.issuer }) };
}

export const denyRedirect = (check: Extract<AuthorizeCheck, { type: "ok" }>, info: OriginInfo) =>
  buildRedirect(check.redirectUri, { error: "access_denied", error_description: "The user denied the request.", state: check.state, iss: info.issuer });

// ---------------------------------------------------------------- pencabutan grant
export async function revokeGrantById(supabase: SupabaseClient, grantId: string): Promise<void> {
  const now = new Date().toISOString();
  await supabase.from("mcp_oauth_grants").update({ revoked_at: now }).eq("id", grantId).is("revoked_at", null);
  await supabase.from("mcp_oauth_tokens").update({ revoked_at: now }).eq("grant_id", grantId).is("revoked_at", null);
}

// ---------------------------------------------------------------- token endpoint
interface GrantRow {
  id: string;
  user_id: string;
  client_id: string;
  scopes: string[];
  resource: string;
  revoked_at: string | null;
}

async function loadGrant(supabase: SupabaseClient, id: string): Promise<GrantRow | null> {
  const { data } = await supabase.from("mcp_oauth_grants").select("id, user_id, client_id, scopes, resource, revoked_at").eq("id", id).maybeSingle();
  return (data as GrantRow | null) ?? null;
}

async function isAdmin(supabase: SupabaseClient, userId: string): Promise<boolean> {
  const { data } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
  return (data as { role?: string } | null)?.role === "admin";
}

async function issueTokens(supabase: SupabaseClient, grant: GrantRow): Promise<CoreResult> {
  const access = generateAccessToken();
  const refresh = generateRefreshToken();
  const { error } = await supabase.from("mcp_oauth_tokens").insert([
    { token_hash: hashSecret(access), grant_id: grant.id, kind: "access", expires_at: isoIn(ACCESS_TTL_SECONDS) },
    { token_hash: hashSecret(refresh), grant_id: grant.id, kind: "refresh", expires_at: isoIn(REFRESH_TTL_DAYS * 86400) },
  ]);
  if (error) return oauthError(503, "temporarily_unavailable", "Tokens could not be stored.");
  return {
    status: 200,
    headers: NO_STORE,
    body: { access_token: access, token_type: "Bearer", expires_in: ACCESS_TTL_SECONDS, refresh_token: refresh, scope: scopeString(grant.scopes) },
  };
}

/** Pembersihan oportunistik: kode kedaluwarsa dan token kedaluwarsa > 7 hari, maksimal 100 baris per panggilan. */
export async function cleanupExpired(supabase: SupabaseClient, now = new Date()): Promise<void> {
  try {
    const { data: codes } = await supabase.from("mcp_oauth_codes").select("code_hash").lt("expires_at", now.toISOString()).limit(100);
    const ch = ((codes as { code_hash: string }[] | null) || []).map((r) => r.code_hash);
    if (ch.length > 0) await supabase.from("mcp_oauth_codes").delete().in("code_hash", ch);
    const cutoff = new Date(now.getTime() - 7 * 86_400_000).toISOString();
    const { data: toks } = await supabase.from("mcp_oauth_tokens").select("token_hash").lt("expires_at", cutoff).limit(100);
    const th = ((toks as { token_hash: string }[] | null) || []).map((r) => r.token_hash);
    if (th.length > 0) await supabase.from("mcp_oauth_tokens").delete().in("token_hash", th);
  } catch {
    // best-effort
  }
}

const str = (v: unknown) => (typeof v === "string" ? v : undefined);

export async function exchangeToken(supabase: SupabaseClient, form: Record<string, unknown>, info: OriginInfo, now = new Date()): Promise<CoreResult> {
  const grantType = str(form.grant_type);
  const res = form.resource === undefined || form.resource === "" ? undefined : str(form.resource);
  if (res !== undefined && res !== info.resource) return oauthError(400, "invalid_target", "resource does not match this server.");

  if (grantType === "authorization_code") {
    const code = str(form.code);
    const verifier = str(form.code_verifier);
    const clientId = str(form.client_id);
    const redirectUri = str(form.redirect_uri);
    if (!code || !verifier || !clientId || !redirectUri) return oauthError(400, "invalid_request", "code, code_verifier, client_id and redirect_uri are required.");
    const hash = hashSecret(code);
    const { data: row } = await supabase.from("mcp_oauth_codes").select("code_hash, grant_id, code_challenge, redirect_uri, resource, expires_at, used_at").eq("code_hash", hash).maybeSingle();
    if (!row) return oauthError(400, "invalid_grant", "Unknown or expired authorization code.");
    const c = row as { grant_id: string; code_challenge: string; redirect_uri: string; resource: string; expires_at: string; used_at: string | null };
    // Klaim atomik: hanya satu permintaan yang bisa mengubah used_at dari NULL.
    const { data: claimed } = await supabase.from("mcp_oauth_codes").update({ used_at: now.toISOString() }).eq("code_hash", hash).is("used_at", null).select("code_hash");
    if (!claimed || (claimed as unknown[]).length === 0 || c.used_at) {
      await revokeGrantById(supabase, c.grant_id); // kode dipakai ulang: cabut grant terkait
      return oauthError(400, "invalid_grant", "Authorization code was already used.");
    }
    if (new Date(c.expires_at).getTime() <= now.getTime()) return oauthError(400, "invalid_grant", "Authorization code has expired.");
    const grant = await loadGrant(supabase, c.grant_id);
    if (!grant || grant.revoked_at) return oauthError(400, "invalid_grant", "The authorization was revoked.");
    const client = await loadClient(supabase, clientId);
    if (!client || client.id !== grant.client_id) return oauthError(400, "invalid_grant", "client_id does not match the authorization.");
    if (redirectUri !== c.redirect_uri) return oauthError(400, "invalid_grant", "redirect_uri does not match the authorization request.");
    if (c.resource !== info.resource || grant.resource !== info.resource) return oauthError(400, "invalid_grant", "The code was issued for another server.");
    if (!verifyPkce(verifier, c.code_challenge, "S256")) return oauthError(400, "invalid_grant", "PKCE verification failed.");
    if (!(await isAdmin(supabase, grant.user_id))) return oauthError(400, "invalid_grant", "The account is no longer an administrator.");
    await cleanupExpired(supabase, now);
    return issueTokens(supabase, grant);
  }

  if (grantType === "refresh_token") {
    const refresh = str(form.refresh_token);
    const clientId = str(form.client_id);
    if (!refresh || !refresh.startsWith(REFRESH_PREFIX) || refresh.length > 200) return oauthError(400, "invalid_grant", "Invalid refresh token.");
    const hash = hashSecret(refresh);
    const { data: row } = await supabase.from("mcp_oauth_tokens").select("token_hash, grant_id, kind, expires_at, used_at, revoked_at").eq("token_hash", hash).maybeSingle();
    const t = row as { grant_id: string; kind: string; expires_at: string; used_at: string | null; revoked_at: string | null } | null;
    if (!t || t.kind !== "refresh") return oauthError(400, "invalid_grant", "Invalid refresh token.");
    if (t.used_at) {
      await revokeGrantById(supabase, t.grant_id); // refresh lama dipakai lagi: dugaan pencurian, cabut seluruh grant
      return oauthError(400, "invalid_grant", "Refresh token was already used; the authorization has been revoked.");
    }
    if (t.revoked_at) return oauthError(400, "invalid_grant", "Refresh token was revoked.");
    if (new Date(t.expires_at).getTime() <= now.getTime()) return oauthError(400, "invalid_grant", "Refresh token has expired.");
    const { data: claimed } = await supabase.from("mcp_oauth_tokens").update({ used_at: now.toISOString() }).eq("token_hash", hash).is("used_at", null).select("token_hash");
    if (!claimed || (claimed as unknown[]).length === 0) {
      await revokeGrantById(supabase, t.grant_id);
      return oauthError(400, "invalid_grant", "Refresh token was already used; the authorization has been revoked.");
    }
    const grant = await loadGrant(supabase, t.grant_id);
    if (!grant || grant.revoked_at) return oauthError(400, "invalid_grant", "The authorization was revoked.");
    if (grant.resource !== info.resource) return oauthError(400, "invalid_grant", "The token was issued for another server.");
    if (clientId) {
      const client = await loadClient(supabase, clientId);
      if (!client || client.id !== grant.client_id) return oauthError(400, "invalid_grant", "client_id does not match the authorization.");
    }
    if (!(await isAdmin(supabase, grant.user_id))) return oauthError(400, "invalid_grant", "The account is no longer an administrator.");
    await cleanupExpired(supabase, now);
    return issueTokens(supabase, grant);
  }

  return oauthError(400, "unsupported_grant_type", "grant_type must be authorization_code or refresh_token.");
}

// ---------------------------------------------------------------- revoke (RFC 7009): selalu 200
export async function revokeToken(supabase: SupabaseClient, token: unknown): Promise<void> {
  if (typeof token !== "string" || token.length === 0 || token.length > 200) return;
  if (!token.startsWith(ACCESS_PREFIX) && !token.startsWith(REFRESH_PREFIX)) return;
  const hash = hashSecret(token);
  const { data } = await supabase.from("mcp_oauth_tokens").select("grant_id, kind").eq("token_hash", hash).maybeSingle();
  if (!data) return;
  const t = data as { grant_id: string; kind: string };
  if (t.kind === "refresh") await revokeGrantById(supabase, t.grant_id);
  else await supabase.from("mcp_oauth_tokens").update({ revoked_at: new Date().toISOString() }).eq("token_hash", hash).is("revoked_at", null);
}

// ---------------------------------------------------------------- dipakai /api/mcp
export type AccessDecision =
  | { ok: true; grantId: string; userId: string; scopes: string[]; lastUsedAt: string | null }
  | { ok: false; status: 401 | 403; message: string };

export async function resolveAccessToken(supabase: SupabaseClient, token: string, info: OriginInfo, now = new Date()): Promise<AccessDecision> {
  const { data: row } = await supabase.from("mcp_oauth_tokens").select("grant_id, kind, expires_at, revoked_at").eq("token_hash", hashSecret(token)).maybeSingle();
  const t = row as { grant_id: string; kind: string; expires_at: string; revoked_at: string | null } | null;
  if (!t || t.kind !== "access") return { ok: false, status: 401, message: "Invalid access token." };
  if (t.revoked_at) return { ok: false, status: 401, message: "Access token has been revoked." };
  if (new Date(t.expires_at).getTime() <= now.getTime()) return { ok: false, status: 401, message: "Access token has expired." };
  const { data: g } = await supabase.from("mcp_oauth_grants").select("id, user_id, scopes, resource, revoked_at, last_used_at").eq("id", t.grant_id).maybeSingle();
  const grant = g as (GrantRow & { last_used_at: string | null }) | null;
  if (!grant || grant.revoked_at) return { ok: false, status: 401, message: "Access has been revoked." };
  if (grant.resource !== info.resource) return { ok: false, status: 401, message: "Access token was issued for another server." };
  if (!(await isAdmin(supabase, grant.user_id))) return { ok: false, status: 403, message: "Token owner is not an administrator." };
  return { ok: true, grantId: grant.id, userId: grant.user_id, scopes: grant.scopes, lastUsedAt: grant.last_used_at };
}

export { canWrite };
