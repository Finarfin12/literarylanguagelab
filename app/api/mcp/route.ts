// app/api/mcp/route.ts
// Server MCP admin (Streamable HTTP, JSON-RPC 2.0 lewat POST). Spek docs/v6/13 (M1–M6).
// Alur: Origin check -> token Bearer -> hash -> cari di admin_mcp_tokens -> peran admin -> batas laju -> dispatch -> audit.
// Semua akses data memakai service role di server setelah pemeriksaan admin; API key provider tidak pernah lewat sini.

import { NextResponse } from "next/server";
import { getServiceClient } from "@/lib/ai/admin-client";
import { resolveProviderKey } from "@/lib/ai/resolve";
import { logAdminAction } from "@/lib/admin-audit";
import { createRateLimiter, evaluateToken, hashToken, originAllowed, parseBearer, RATE_LIMIT_PER_MINUTE, summarizeArgs, type TokenRow } from "@/lib/mcp/auth";
import { handleBody, MAX_BODY_BYTES, RPC } from "@/lib/mcp/server";
import { ALL_TOOLS } from "@/lib/mcp/tools";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const tokenLimiter = createRateLimiter(RATE_LIMIT_PER_MINUTE, 60_000);
const failLimiter = createRateLimiter(20, 60_000);

const NO_STORE = { "Cache-Control": "no-store" };

function rpcError(status: number, code: number, message: string, headers: Record<string, string> = {}) {
  return NextResponse.json({ jsonrpc: "2.0", id: null, error: { code, message } }, { status, headers: { ...NO_STORE, ...headers } });
}

const unauthorized = (message: string) => rpcError(401, RPC.INVALID_REQUEST, message, { "WWW-Authenticate": 'Bearer realm="lll-admin"' });

export async function POST(request: Request) {
  if (!originAllowed(request.headers.get("origin"), request.headers.get("host"))) {
    return rpcError(403, RPC.INVALID_REQUEST, "Origin not allowed.");
  }

  const supabase = getServiceClient();
  if (!supabase) return rpcError(503, RPC.INTERNAL, "MCP is not available: the server has no Supabase service role configured.");

  const ip = (request.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
  const token = parseBearer(request.headers.get("authorization"));
  if (!token) {
    if (!failLimiter.take(ip)) return rpcError(429, RPC.INVALID_REQUEST, "Too many failed attempts. Try again in a minute.", { "Retry-After": "60" });
    return unauthorized("Missing or malformed access token. Send 'Authorization: Bearer lllmcp_…' (create one in Admin → MCP).");
  }

  const hash = hashToken(token);
  const { data: row, error: tokenError } = await supabase.from("admin_mcp_tokens").select("id, user_id, expires_at, revoked_at").eq("token_hash", hash).maybeSingle();
  if (tokenError) {
    return rpcError(503, RPC.INTERNAL, "MCP tokens are not available yet: apply migration 0033_admin_mcp.sql.");
  }
  if (!row) {
    if (!failLimiter.take(ip)) return rpcError(429, RPC.INVALID_REQUEST, "Too many failed attempts. Try again in a minute.", { "Retry-After": "60" });
    return unauthorized("Invalid access token.");
  }
  const tokenRow = row as TokenRow;

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", tokenRow.user_id).maybeSingle();
  const decision = evaluateToken(tokenRow, profile?.role);
  if (!decision.ok) {
    await supabase.from("admin_mcp_audit").insert({ token_id: tokenRow.id, user_id: tokenRow.user_id, tool: "(auth)", status: "denied", error: decision.message });
    return decision.status === 403 ? rpcError(403, RPC.INVALID_REQUEST, decision.message) : unauthorized(decision.message);
  }

  if (!tokenLimiter.take(hash)) {
    return rpcError(429, RPC.INVALID_REQUEST, `Rate limit: at most ${RATE_LIMIT_PER_MINUTE} requests per minute per token.`, { "Retry-After": "30" });
  }

  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_BODY_BYTES) return rpcError(413, RPC.INVALID_REQUEST, "Request body too large.");
  const raw = await request.text();

  await supabase.from("admin_mcp_tokens").update({ last_used_at: new Date().toISOString() }).eq("id", tokenRow.id);

  const writeTools = new Set(ALL_TOOLS.filter((t) => t.write).map((t) => t.name));
  const result = await handleBody(raw, {
    tools: ALL_TOOLS,
    ctx: { supabase, userId: tokenRow.user_id, tokenId: tokenRow.id, resolveProviderKey },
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
          await logAdminAction({ actorId: tokenRow.user_id, action: `mcp.${rec.tool}`, target: tokenRow.id, after: summarizeArgs(rec.args) });
        }
      } catch {
        // Audit best-effort: kegagalan mencatat tidak boleh menggagalkan panggilan.
      }
    },
  });

  if (result.body === null) return new NextResponse(null, { status: result.status, headers: NO_STORE });
  return NextResponse.json(result.body, { status: result.status, headers: NO_STORE });
}

function methodNotAllowed() {
  return new NextResponse(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: RPC.INVALID_REQUEST, message: "This MCP server answers POST only (no server-initiated stream)." } }), {
    status: 405,
    headers: { Allow: "POST", "Content-Type": "application/json", ...NO_STORE },
  });
}

export const GET = methodNotAllowed;
export const DELETE = methodNotAllowed;
