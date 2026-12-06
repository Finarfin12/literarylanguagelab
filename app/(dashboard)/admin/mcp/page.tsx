import { headers } from "next/headers";
import { Plug } from "lucide-react";
import { requireAdminPage } from "../_lib/guard";
import { AdminPageHeader, MigrationNotice } from "../_lib/ui";
import { getServiceClient } from "@/lib/ai/admin-client";
import { MCP_OAUTH_ENABLED } from "@/lib/mcp/oauth";
import McpManager, { type AuditView, type GrantView, type TokenView } from "./McpManager";

export const dynamic = "force-dynamic";

const auditGrantId = (row: unknown): string | null => (row as { grant_id?: string | null }).grant_id ?? null;

export default async function AdminMcpPage() {
  const { supabase } = await requireAdminPage();

  const [tokensRes, auditWithGrant] = await Promise.all([
    supabase.from("admin_mcp_tokens").select("id, name, token_hint, expires_at, last_used_at, revoked_at, created_at").order("created_at", { ascending: false }),
    supabase.from("admin_mcp_audit").select("id, tool, args_summary, status, error, created_at, grant_id").order("created_at", { ascending: false }).limit(100),
  ]);
  // Sebelum migrasi 0034 kolom grant_id belum ada: ulangi tanpa kolom itu supaya riwayat token manual tetap tampil.
  const auditRes = auditWithGrant.error
    ? await supabase.from("admin_mcp_audit").select("id, tool, args_summary, status, error, created_at").order("created_at", { ascending: false }).limit(100)
    : auditWithGrant;
  // Aplikasi terhubung (OAuth, migrasi 0034): bila tabel belum ada, bagian itu menampilkan pemberitahuan dan token manual tetap berfungsi.
  const grantsRes = await supabase.from("mcp_oauth_grants").select("id, client_id, scopes, created_at, last_used_at, revoked_at").is("revoked_at", null).order("created_at", { ascending: false });
  const clientNames = new Map<string, string>();
  const service = getServiceClient();
  const clientIds = [...new Set((grantsRes.data || []).map((g) => g.client_id as string))];
  if (service && clientIds.length > 0) {
    const { data: clients } = await service.from("mcp_oauth_clients").select("id, client_name").in("id", clientIds);
    for (const c of clients || []) clientNames.set(c.id as string, c.client_name as string);
  }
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
  const grants: GrantView[] = (grantsRes.data || []).map((g) => ({
    id: g.id as string,
    clientName: clientNames.get(g.client_id as string) ?? "Aplikasi AI",
    canWrite: ((g.scopes as string[]) || []).includes("mcp:write"),
    lastUsedAt: g.last_used_at as string | null,
    createdAt: g.created_at as string,
  }));
  const grantName = new Map(grants.map((g) => [g.id, g.clientName]));
  const audit: AuditView[] = (auditRes.data || []).map((a) => ({
    id: a.id,
    source: auditGrantId(a) ? `OAuth: ${grantName.get(auditGrantId(a)!) ?? "aplikasi dicabut"}` : "Token manual",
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
        description="Hubungkan aplikasi AI (Claude, Codex, ChatGPT) ke data admin dengan login biasa, cabut aksesnya kapan saja, dan pantau panggilan terakhir."
      />
      {error ? <MigrationNotice file="0033_admin_mcp.sql" message={error.message} /> : <McpManager url={url} tokens={tokens} audit={audit} grants={grants} oauthEnabled={MCP_OAUTH_ENABLED} oauthMissing={!!grantsRes.error} />}
    </div>
  );
}
