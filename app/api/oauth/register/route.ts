// POST /api/oauth/register: pendaftaran klien otomatis (RFC 7591), hanya klien publik. Logika di lib/mcp/oauth-http.ts.
import { getServiceClient } from "@/lib/ai/admin-client";
import { handleOptions, handleRegister } from "@/lib/mcp/oauth-http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = (request: Request) => handleRegister(request, getServiceClient());
export const OPTIONS = handleOptions;