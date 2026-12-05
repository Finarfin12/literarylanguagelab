import { headers } from "next/headers";
import { Plug } from "lucide-react";
import { requireAdminPage } from "../_lib/guard";
import { AdminPageHeader, MigrationNotice } from "../_lib/ui";
import McpManager, { type AuditView, type TokenView } from "./McpManager";

export const dynamic = "force-dynamic";

export default async function AdminMcpPage() {
  const { supabase } = await requireAdminPage();

  const [tokensRes, auditRes] = await Promise.all([
    supabase.from("admin_mcp_tokens").select("id, name, token_hint, expires_at, last_used_at, revoked_at, created_at").order("created_at", { ascending: false }),
    supabase.from("admin_mcp_audit").select("id, tool, args_summary, status, error, created_at").order("created_at", { ascending: false }).limit(100),
  ]);
  const error = tokensRes.error || auditRes.error;

  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const proto = h.get("x-forwarded-proto") || (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  const url = `${proto}://${host}/api/mcp`;

  const tokens: TokenView[] = (tokensRes.data || []).map((t) => ({
    id: t.id,
    name: t.name,
    hint: t.token_hint,
    expiresAt: t.expires_at,
    lastUsedAt: t.last_used_at,
    revokedAt: t.revoked_at,
    createdAt: t.created_at,
  }));
  const audit: AuditView[] = (auditRes.data || []).map((a) => ({
    id: a.id,
    tool: a.tool,
    args: a.args_summary ? JSON.stringify(a.args_summary).slice(0, 300) : "",
    status: a.status,
    error: a.error,
    createdAt: a.created_at,
  }));

  return (
    <div className="p-4 lg:p-8 max-w-6xl mx-auto pb-24">
      <AdminPageHeader
        icon={<Plug className="w-7 h-7" />}
        title="MCP admin"
        description="Kelola aplikasi lewat AI (Claude Desktop, Claude Code, Codex). Buat token pribadi, salin konfigurasinya, dan pantau panggilan terakhir."
      />
      {error ? <MigrationNotice file="0033_admin_mcp.sql" message={error.message} /> : <McpManager url={url} tokens={tokens} audit={audit} />}
    </div>
  );
}
