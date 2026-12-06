// lib/mcp/types.ts
import type { SupabaseClient } from "@supabase/supabase-js";
import type { JsonSchema } from "./schema";

export interface ToolContext {
  /** Klien service role (server saja). Alat tidak pernah menerima atau mengembalikan API key. */
  supabase: SupabaseClient;
  /** Admin pemilik token. */
  userId: string;
  /** Token manual (lllmcp_). Kosong untuk panggilan lewat OAuth. */
  tokenId?: string;
  /** Grant OAuth (aplikasi terhubung). Kosong untuk token manual. */
  grantId?: string;
  /** Kunci enkripsi/dekripsi hanya dipakai untuk memanggil provider dari alat sinkron model. */
  resolveProviderKey?: (provider: { api_key_encrypted: string | null; env_key_name: string | null }) => string | null;
}

export interface ToolResult {
  /** Dikirim ke klien sebagai JSON (content[0].text dan structuredContent). */
  data: unknown;
}

export interface McpTool {
  name: string;
  /** Deskripsi singkat dalam bahasa Inggris (dibaca AI). */
  description: string;
  inputSchema: JsonSchema;
  /** Alat yang mengubah data; dipakai untuk anotasi dan audit. */
  write: boolean;
  handler: (args: Record<string, unknown>, ctx: ToolContext) => Promise<ToolResult>;
}

/** Galat yang pesannya aman ditampilkan ke klien MCP. */
export class ToolError extends Error {}
