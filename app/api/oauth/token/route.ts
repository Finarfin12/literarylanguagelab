// POST /api/oauth/token: authorization_code (PKCE S256) dan refresh_token dengan rotasi. Logika di lib/mcp/oauth-http.ts.
import { getServiceClient } from "@/lib/ai/admin-client";
import { handleOptions, handleToken } from "@/lib/mcp/oauth-http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = (request: Request) => handleToken(request, getServiceClient());
export const OPTIONS = handleOptions;