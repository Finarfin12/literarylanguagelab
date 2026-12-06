// lib/mcp/http.ts
// Handler HTTP untuk /api/mcp (Request -> Response), dipisah dari route supaya bisa diuji dengan Supabase palsu.
// Alur: Origin check -> Bearer. Token manual `lllmcp_` berjalan persis seperti sebelumnya (admin_mcp_tokens). Token OAuth `lllat_`
// dicari di mcp_oauth_tokens, grant harus aktif, resource harus sama dengan origin permintaan, peran admin dicek setiap permintaan,
// dan scope menentukan alat tulis. Semua 401 tanpa token yang dikenal menunjuk metadata OAuth lewat WWW-Authenticate.

import type { SupabaseClient } from "@supabase/supabase-js";
import { createRateLimiter, evaluateToken, hashToken, originAllowed, parseBearer, RATE_LIMIT_PER_MINUTE, summarizeArgs, type TokenRow } from "./auth";
import { ACCESS_PREFIX, bearerValue, buildWwwAuthenticate, canWrite, MCP_OAUTH_ENABLED, type OriginInfo } from "./oauth";
import { resolveAccessToken } from "./oauth-core";
import { originOf } from "./oauth-http";
import { handleBody, MAX_BODY_BYTES, RPC } from "./server";
import type { McpTool, ToolContext } from "./types";

export const tokenLimiter = createRateLimiter(RATE_LIMIT_PER_MINUTE, 60_000);
export const failLimiter = createRateLimiter(20, 60_000);

const NO_STORE = { "Cache-Control": "no-store" };

function rpcError(status: number, code: number, message: string, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code, message } }), { status, headers: { "Content-Type": "application/json", ...NO_STORE, ...headers } });
}

export interface McpDeps {
  supabase: SupabaseClient | null;
  tools: McpTool[];
  resolveProviderKey?: ToolContext["resolveProviderKey"];
  /** Pencatatan aksi admin (audit umum); opsional agar uji tidak menyentuh tabel lain. */
  logAdmin?: (entry: { actorId: string; action: string; target: string; after: unknown }) => Promise<void> | void;
}

/** Header 401: dengan metadata OAuth bila host dikenal dan OAuth aktif; selain itu header lama. */
function challenge(info: OriginInfo | null, error?: "invalid_token"): Record<string, string> {
  return { "WWW-Authenticate": MCP_OAUTH_ENABLED && info ? buildWwwAuthenticate(info, error) : 'Bearer realm="lll-admin"' };
}

export async function handleMcpRequest(request: Request, deps: McpDeps): Promise<Response> {
  if (!originAllowed(request.headers.get("origin"), request.headers.get("host"))) {
    return rpcError(403, RPC.INVALID_REQUEST, "Origin not allowed.");
  }
  const { supabase } = deps;
  if (!supabase) return rpcError(503, RPC.INTERNAL, "MCP is not available: the server has no Supabase service role configured.");

  const info = originOf(request);
  const ip = (request.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
  const bearer = bearerValue(request.headers.get("authorization"));

  // ------------------------------------------------------------ jalur OAuth (lllat_)
  if (MCP_OAUTH_ENABLED && bearer && bearer.startsWith(ACCESS_PREFIX)) {
    if (!info) return rpcError(401, RPC.INVALID_REQUEST, "Unsupported host.", challenge(null));
    const decision = await resolveAccessToken(supabase, bearer, info);
    if (!decision.ok) {
      if (decision.status === 401 && !failLimiter.take(ip)) return rpcError(429, RPC.INVALID_REQUEST, "Too many failed attempts. Try again in a minute.", { "Retry-After": "60" });
      return decision.status === 403 ? rpcError(403, RPC.INVALID_REQUEST, decision.message) : rpcError(401, RPC.INVALID_REQUEST, decision.message, challenge(info, "invalid_token"));
    }
    if (!tokenLimiter.take(`grant:${decision.grantId}`)) {
      return rpcError(429, RPC.INVALID_REQUEST, `Rate limit: at most ${RATE_LIMIT_PER_MINUTE} requests per minute per connection.`, { "Retry-After": "30" });
    }
    const declared = Number(request.headers.get("content-length") || 0);
    if (declared > MAX_BODY_BYTES) return rpcError(413, RPC.INVALID_REQUEST, "Request body too large.");
    const raw = await request.text();

    const nowMs = Date.now();
    if (!decision.lastUsedAt || nowMs - new Date(decision.lastUsedAt).getTime() > 60_000) {
      await supabase.from("mcp_oauth_grants").update({ last_used_at: new Date(nowMs).toISOString() }).eq("id", decision.grantId);
    }
    const writeTools = new Set(deps.tools.filter((t) => t.write).map((t) => t.name));
    const hidden = canWrite(decision.scopes) ? undefined : writeTools;
    const result = await handleBody(raw, {
      tools: deps.tools,
      hiddenTools: hidden,
      ctx: { supabase, userId: decision.userId, grantId: decision.grantId, resolveProviderKey: deps.resolveProviderKey },
      onCall: async (rec) => {
        try {
          await supabase.from("admin_mcp_audit").insert({
            grant_id: decision.grantId,
            user_id: decision.userId,
            tool: rec.tool,
            args_summary: summarizeArgs(rec.args),
            status: rec.status,
            error: rec.error ? rec.error.slice(0, 500) : null,
          });
          if (rec.status === "ok" && writeTools.has(rec.tool)) {
            await deps.logAdmin?.({ actorId: decision.userId, action: `mcp.${rec.tool}`, target: decision.grantId, after: summarizeArgs(rec.args) });
          }
        } catch {
          // Audit best-effort.
        }
      },
    });
    if (result.body === null) return new Response(null, { status: result.status, headers: NO_STORE });
    return new Response(JSON.stringify(result.body), { status: result.status, headers: { "Content-Type": "application/json", ...NO_STORE } });
  }

  // ------------------------------------------------------------ jalur token manual (lllmcp_): perilaku tidak berubah
  const token = parseBearer(request.headers.get("authorization"));
  if (!token) {
    if (!failLimiter.take(ip)) return rpcError(429, RPC.INVALID_REQUEST, "Too many failed attempts. Try again in a minute.", { "Retry-After": "60" });
    return rpcError(401, RPC.INVALID_REQUEST, "Missing or malformed access token. Connect with OAuth, or send 'Authorization: Bearer lllmcp_…' (create a token in Admin → MCP).", challenge(info));
  }

  const hash = hashToken(token);
  const { data: row, error: tokenError } = await supabase.from("admin_mcp_tokens").select("id, user_id, expires_at, revoked_at").eq("token_hash", hash).maybeSingle();
  if (tokenError) {
    return rpcError(503, RPC.INTERNAL, "MCP tokens are not available yet: apply migration 0033_admin_mcp.sql.");
  }
  if (!row) {
    if (!failLimiter.take(ip)) return rpcError(429, RPC.INVALID_REQUEST, "Too many failed attempts. Try again in a minute.", { "Retry-After": "60" });
    return rpcError(401, RPC.INVALID_REQUEST, "Invalid access token.", { "WWW-Authenticate": 'Bearer realm="lll-admin"' });
  }
  const tokenRow = row as TokenRow;

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", tokenRow.user_id).maybeSingle();
  const decision = evaluateToken(tokenRow, (profile as { role?: string } | null)?.role);
  if (!decision.ok) {
    await supabase.from("admin_mcp_audit").insert({ token_id: tokenRow.id, user_id: tokenRow.user_id, tool: "(auth)", status: "denied", error: decision.message });
    return decision.status === 403 ? rpcError(403, RPC.INVALID_REQUEST, decision.message) : rpcError(401, RPC.INVALID_REQUEST, decision.message, { "WWW-Authenticate": 'Bearer realm="lll-admin"' });
  }

  if (!tokenLimiter.take(hash)) {
    return rpcError(429, RPC.INVALID_REQUEST, `Rate limit: at most ${RATE_LIMIT_PER_MINUTE} requests per minute per token.`, { "Retry-After": "30" });
  }

  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_BODY_BYTES) return rpcError(413, RPC.INVALID_REQUEST, "Request body too large.");
  const raw = await request.text();

  await supabase.from("admin_mcp_tokens").update({ last_used_at: new Date().toISOString() }).eq("id", tokenRow.id);

  const writeTools = new Set(deps.tools.filter((t) => t.write).map((t) => t.name));
  const result = await handleBody(raw, {
    tools: deps.tools,
    ctx: { supabase, userId: tokenRow.user_id, tokenId: tokenRow.id, resolveProviderKey: deps.resolveProviderKey },
    onCall: async (rec) => {
      try {
        await supabase.from("admin_mcp_audit").insert({
          token_id: tokenRow.id,
          user_id: tokenRow.user_id,
          tool: rec.tool,
          args_summary: summarizeArgs(rec.args),
          status: rec.status,
          error: rec.error ? rec.error.slice(0, 500) : null,
        });
        if (rec.status === "ok" && writeTools.has(rec.tool)) {
          await deps.logAdmin?.({ actorId: tokenRow.user_id, action: `mcp.${rec.tool}`, target: tokenRow.id, after: summarizeArgs(rec.args) });
        }
      } catch {
        // Audit best-effort: kegagalan mencatat tidak boleh menggagalkan panggilan.
      }
    },
  });

  if (result.body === null) return new Response(null, { status: result.status, headers: NO_STORE });
  return new Response(JSON.stringify(result.body), { status: result.status, headers: { "Content-Type": "application/json", ...NO_STORE } });
}

export function methodNotAllowed(): Response {
  return new Response(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: RPC.INVALID_REQUEST, message: "This MCP server answers POST only (no server-initiated stream)." } }), {
    status: 405,
    headers: { Allow: "POST", "Content-Type": "application/json", ...NO_STORE },
  });
}
