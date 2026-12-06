"use server";

// Server action halaman izin OAuth: Izinkan atau Tolak. Semua parameter divalidasi ulang dari awal (field tersembunyi tidak dipercaya);
// pengguna harus login sebagai admin. Batas laju 20 per menit per pengguna.

import { notFound, redirect } from "next/navigation";
import { getServiceClient } from "@/lib/ai/admin-client";
import { createRateLimiter } from "@/lib/mcp/auth";
import { MCP_OAUTH_ENABLED, RATE_LIMITS } from "@/lib/mcp/oauth";
import { decideConsent, paramsFrom } from "@/lib/mcp/oauth-consent";
import { requestOrigin, sessionUser } from "./session";

const limiter = createRateLimiter(RATE_LIMITS.authorizePerUser, 60_000);

export async function decide(formData: FormData): Promise<void> {
  if (!MCP_OAUTH_ENABLED) notFound();
  const info = await requestOrigin();
  const supabase = getServiceClient();
  if (!info || !supabase) redirect("/oauth/error?reason=server");
  const user = await sessionUser();
  if (user && !limiter.take(user.id)) redirect("/oauth/error?reason=rate");
  const params = paramsFrom(formData);
  const result = await decideConsent(supabase, params, info, user, {
    allow: formData.get("decision") === "allow",
    allowWrite: formData.get("allow_write") === "on",
  });
  if (result.kind === "redirect") redirect(result.to);
  if (result.kind === "login") redirect(`/login?next=${encodeURIComponent(result.next)}`);
  redirect(`/oauth/error?reason=${result.kind === "forbidden" ? "forbidden" : "invalid"}`);
}
