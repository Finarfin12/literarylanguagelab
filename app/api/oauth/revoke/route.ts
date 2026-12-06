// POST /api/oauth/revoke: pencabutan token (RFC 7009), selalu 200. Logika di lib/mcp/oauth-http.ts.
import { getServiceClient } from "@/lib/ai/admin-client";
import { handleOptions, handleRevoke } from "@/lib/mcp/oauth-http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = (request: Request) => handleRevoke(request, getServiceClient());
export const OPTIONS = handleOptions;