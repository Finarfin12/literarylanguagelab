// GET /.well-known/oauth-authorization-server: Authorization Server Metadata (RFC 8414).
import { handleAuthorizationServerMetadata, handleOptions } from "@/lib/mcp/oauth-http";

export const dynamic = "force-dynamic";

export const GET = (request: Request) => handleAuthorizationServerMetadata(request);
export const OPTIONS = handleOptions;