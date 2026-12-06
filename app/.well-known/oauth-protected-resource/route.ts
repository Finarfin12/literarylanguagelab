// GET /.well-known/oauth-protected-resource: Protected Resource Metadata (RFC 9728) untuk /api/mcp.
import { handleOptions, handleProtectedResourceMetadata } from "@/lib/mcp/oauth-http";

export const dynamic = "force-dynamic";

export const GET = (request: Request) => handleProtectedResourceMetadata(request);
export const OPTIONS = handleOptions;