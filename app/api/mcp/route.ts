// app/api/mcp/route.ts
// Server MCP admin (Streamable HTTP, JSON-RPC 2.0 lewat POST). Spek docs/v6/13 (M1–M6) dan docs/v6/21 (OAuth).
// Logika ada di lib/mcp/http.ts (diuji dengan Supabase palsu): Origin check -> Bearer (token manual lllmcp_ atau OAuth lllat_) -> admin -> batas laju -> dispatch -> audit.
// Semua akses data memakai service role di server setelah pemeriksaan admin; API key provider tidak pernah lewat sini.

import { getServiceClient } from "@/lib/ai/admin-client";
import { resolveProviderKey } from "@/lib/ai/resolve";
import { logAdminAction } from "@/lib/admin-audit";
import { handleMcpRequest, methodNotAllowed } from "@/lib/mcp/http";
import { ALL_TOOLS } from "@/lib/mcp/tools";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  return handleMcpRequest(request, { supabase: getServiceClient(), tools: ALL_TOOLS, resolveProviderKey, logAdmin: (entry) => logAdminAction(entry) });
}

export const GET = methodNotAllowed;
export const DELETE = methodNotAllowed;