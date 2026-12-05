"use server";

// Server action /admin/mcp: buat dan cabut token akses MCP. Token mentah hanya dikembalikan sekali (saat dibuat);
// database hanya menyimpan hash SHA-256. Penulisan memakai service role setelah assertAdmin().

import { revalidatePath } from "next/cache";
import { getServiceClient } from "@/lib/ai/admin-client";
import { logAdminAction } from "@/lib/admin-audit";
import { expiryFromDays, generateToken, hashToken, MAX_ACTIVE_TOKENS_PER_ADMIN, TOKEN_LIFETIMES_DAYS } from "@/lib/mcp/auth";
import { assertAdmin, toErrorMessage, type ActionResult } from "../_lib/guard";

export async function createMcpToken(name: string, days: number): Promise<ActionResult<{ token: string; expiresAt: string }>> {
  try {
    const { user } = await assertAdmin();
    const label = String(name || "").trim();
    if (label.length < 1 || label.length > 80) return { ok: false, error: "Nama token wajib diisi (maksimal 80 karakter)." };
    if (!(TOKEN_LIFETIMES_DAYS as readonly number[]).includes(days)) return { ok: false, error: "Masa berlaku tidak valid." };
    const supabase = getServiceClient();
    if (!supabase) return { ok: false, error: "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di server." };

    const { data: active, error: listError } = await supabase
      .from("admin_mcp_tokens")
      .select("id")
      .eq("user_id", user.id)
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString());
    if (listError) return { ok: false, error: `Tabel token belum siap (jalankan migrasi 0033_admin_mcp.sql). ${listError.message}` };
    if ((active || []).length >= MAX_ACTIVE_TOKENS_PER_ADMIN) {
      return { ok: false, error: `Maksimal ${MAX_ACTIVE_TOKENS_PER_ADMIN} token aktif. Cabut yang tidak dipakai dulu.` };
    }

    const token = generateToken();
    const expiresAt = expiryFromDays(days);
    const { error } = await supabase.from("admin_mcp_tokens").insert({
      user_id: user.id,
      name: label,
      token_hash: hashToken(token),
      token_hint: token.slice(-4),
      expires_at: expiresAt,
    });
    if (error) return { ok: false, error: error.message };

    await logAdminAction({ actorId: user.id, action: "mcp.token_create", target: label, after: { name: label, days } });
    revalidatePath("/admin/mcp");
    return { ok: true, data: { token, expiresAt } };
  } catch (error) {
    return { ok: false, error: toErrorMessage(error) };
  }
}

export async function revokeMcpToken(id: string): Promise<ActionResult> {
  try {
    const { user } = await assertAdmin();
    const supabase = getServiceClient();
    if (!supabase) return { ok: false, error: "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di server." };
    const { data, error } = await supabase
      .from("admin_mcp_tokens")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", user.id)
      .is("revoked_at", null)
      .select("id, name");
    if (error) return { ok: false, error: error.message };
    if (!data || data.length === 0) return { ok: false, error: "Token tidak ditemukan atau sudah dicabut." };
    await logAdminAction({ actorId: user.id, action: "mcp.token_revoke", target: data[0].name });
    revalidatePath("/admin/mcp");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: toErrorMessage(error) };
  }
}
