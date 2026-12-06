// Pembantu server untuk halaman izin OAuth: origin dari header dan pengguna dari sesi Supabase.
import { headers } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { deriveOrigin, type OriginInfo } from "@/lib/mcp/oauth";
import type { SessionUser } from "@/lib/mcp/oauth-consent";

export async function requestOrigin(): Promise<OriginInfo | null> {
  const h = await headers();
  return deriveOrigin({ host: h.get("host"), forwardedHost: h.get("x-forwarded-host"), forwardedProto: h.get("x-forwarded-proto") });
}

export async function sessionUser(): Promise<SessionUser | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return { id: user.id, isAdmin: profile?.role === "admin" };
}