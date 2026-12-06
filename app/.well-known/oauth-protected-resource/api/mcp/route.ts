// GET /.well-known/oauth-protected-resource/api/mcp: PRM menurut path resource (RFC 9728, bagian 3.1).
import { handleOptions, handleProtectedResourceMetadata } from "@/lib/mcp/oauth-http";

export const dynamic = "force-dynamic";

export const GET = (request: Request) => handleProtectedResourceMetadata(request);
export const OPTIONS = handleOptions;