// lib/mcp/oauth-http.ts
// Handler HTTP (Request -> Response) untuk endpoint OAuth MCP dan metadata. Route di app/ hanyalah pembungkus tipis,
// sehingga alur lengkap diuji dengan Request/Response biasa dan Supabase palsu (tests/mcp-oauth-flow.test.mts).
// CORS `*` tanpa kredensial dan Cache-Control: no-store (metadata boleh di-cache 5 menit). Batas laju lewat createRateLimiter.

import type { SupabaseClient } from "@supabase/supabase-js";
import { createRateLimiter } from "./auth";
import { buildAuthorizationServerMetadata, buildProtectedResourceMetadata, deriveOrigin, MCP_OAUTH_ENABLED, RATE_LIMITS, type OriginInfo } from "./oauth";
import { exchangeToken, registerClient, revokeToken, type CoreResult } from "./oauth-core";

export const limiters = {
  register: createRateLimiter(RATE_LIMITS.register, 60_000),
  token: createRateLimiter(RATE_LIMITS.token, 60_000),
};

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, MCP-Protocol-Version",
  "Access-Control-Max-Age": "600",
};
const MAX_FORM_BYTES = 20_000;

export function originOf(request: Request): OriginInfo | null {
  return deriveOrigin({ host: request.headers.get("host"), forwardedHost: request.headers.get("x-forwarded-host"), forwardedProto: request.headers.get("x-forwarded-proto") });
}
export const clientIp = (request: Request) => (request.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();

function json(status: number, body: unknown, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...CORS, ...headers } });
}
const fromCore = (r: CoreResult) => json(r.status, r.body, r.headers);
const disabled = () => json(404, { error: "not_found", error_description: "OAuth is disabled on this server." }, { "Cache-Control": "no-store" });
const badHost = () => json(400, { error: "invalid_request", error_description: "This host is not allowed to issue tokens." }, { "Cache-Control": "no-store" });
const tooMany = () => json(429, { error: "rate_limited", error_description: "Too many requests. Try again in a minute." }, { "Cache-Control": "no-store", "Retry-After": "60" });
const unavailable = () => json(503, { error: "temporarily_unavailable", error_description: "The server has no Supabase service role configured." }, { "Cache-Control": "no-store" });

export const handleOptions = () => MCP_OAUTH_ENABLED ? new Response(null, { status: 204, headers: CORS }) : disabled();

// ---------------------------------------------------------------- metadata
export function handleProtectedResourceMetadata(request: Request): Response {
  if (!MCP_OAUTH_ENABLED) return disabled();
  const info = originOf(request);
  if (!info) return badHost();
  return json(200, buildProtectedResourceMetadata(info), { "Cache-Control": "public, max-age=300" });
}
export function handleAuthorizationServerMetadata(request: Request): Response {
  if (!MCP_OAUTH_ENABLED) return disabled();
  const info = originOf(request);
  if (!info) return badHost();
  return json(200, buildAuthorizationServerMetadata(info), { "Cache-Control": "public, max-age=300" });
}

// ---------------------------------------------------------------- register / token / revoke
async function readBody(request: Request): Promise<{ ok: true; text: string } | { ok: false }> {
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_FORM_BYTES) return { ok: false };
  const text = await request.text();
  return text.length > MAX_FORM_BYTES ? { ok: false } : { ok: true, text };
}

export async function handleRegister(request: Request, supabase: SupabaseClient | null): Promise<Response> {
  if (!MCP_OAUTH_ENABLED) return disabled();
  if (!originOf(request)) return badHost();
  if (!limiters.register.take(clientIp(request))) return tooMany();
  if (!supabase) return unavailable();
  const body = await readBody(request);
  if (!body.ok) return json(413, { error: "invalid_client_metadata", error_description: "Request body too large." }, { "Cache-Control": "no-store" });
  let parsed: unknown;
  try {
    parsed = JSON.parse(body.text);
  } catch {
    return json(400, { error: "invalid_client_metadata", error_description: "Body must be valid JSON." }, { "Cache-Control": "no-store" });
  }
  return fromCore(await registerClient(supabase, parsed));
}

function parseForm(contentType: string, text: string): Record<string, unknown> | null {
  if (/application\/json/i.test(contentType)) {
    try {
      const v = JSON.parse(text);
      return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
    } catch {
      return null;
    }
  }
  return Object.fromEntries(new URLSearchParams(text));
}

export async function handleToken(request: Request, supabase: SupabaseClient | null): Promise<Response> {
  if (!MCP_OAUTH_ENABLED) return disabled();
  const info = originOf(request);
  if (!info) return badHost();
  if (!limiters.token.take(clientIp(request))) return tooMany();
  if (!supabase) return unavailable();
  const body = await readBody(request);
  if (!body.ok) return json(413, { error: "invalid_request", error_description: "Request body too large." }, { "Cache-Control": "no-store" });
  const form = parseForm(request.headers.get("content-type") || "", body.text);
  if (!form) return json(400, { error: "invalid_request", error_description: "Malformed request body." }, { "Cache-Control": "no-store" });
  return fromCore(await exchangeToken(supabase, form, info));
}

export async function handleRevoke(request: Request, supabase: SupabaseClient | null): Promise<Response> {
  if (!MCP_OAUTH_ENABLED) return disabled();
  if (!originOf(request)) return badHost();
  if (!limiters.token.take(clientIp(request))) return tooMany();
  if (!supabase) return unavailable();
  const body = await readBody(request);
  const form = body.ok ? parseForm(request.headers.get("content-type") || "", body.text) : null;
  if (form) await revokeToken(supabase, form.token);
  return new Response(null, { status: 200, headers: { ...CORS, "Cache-Control": "no-store" } });
}
