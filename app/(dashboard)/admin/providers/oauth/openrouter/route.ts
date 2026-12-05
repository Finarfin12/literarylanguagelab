// OpenRouter OAuth PKCE (spek docs/v6/13, O1). Dua langkah dalam satu route:
//   GET ?start=1  -> buat code_verifier (cookie httpOnly 10 menit) lalu alihkan admin ke https://openrouter.ai/auth
//   GET ?code=... -> tukar kode + verifier jadi API key, simpan terenkripsi sebagai provider OpenRouter, lalu buka tab Model
// Alur dan URL diverifikasi dari https://openrouter.ai/docs/guides/overview/auth/oauth. Kunci tidak pernah dicatat/dikirim ke klien.

import { NextResponse, type NextRequest } from "next/server";
import { assertAdmin, toErrorMessage } from "../../../_lib/guard";
import { encryptSecret, maskSecret } from "@/lib/ai/crypto";
import { invalidateAIRegistryCache } from "@/lib/ai/resolve";
import { logAdminAction } from "@/lib/admin-audit";
import { OPENROUTER_BASE_URL } from "@/lib/ai/presets";
import { buildAuthorizationUrl, createCodeVerifier, exchangeCodeForKey, PKCE_COOKIE, PKCE_MAX_AGE_SECONDS } from "@/lib/ai/openrouter-oauth";

export const dynamic = "force-dynamic";

const CALLBACK_PATH = "/admin/providers/oauth/openrouter";

function origin(request: NextRequest): string {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || request.nextUrl.host;
  const proto = request.headers.get("x-forwarded-proto") || request.nextUrl.protocol.replace(":", "");
  return `${proto}://${host}`;
}

function back(request: NextRequest, path: string, error?: string) {
  const url = new URL(path, origin(request));
  if (error) url.searchParams.set("oauth_error", error);
  const res = NextResponse.redirect(url);
  res.cookies.delete({ name: PKCE_COOKIE, path: CALLBACK_PATH });
  return res;
}

export async function GET(request: NextRequest) {
  try {
    await assertAdmin();
  } catch {
    return NextResponse.redirect(new URL("/login", origin(request)));
  }

  const params = request.nextUrl.searchParams;

  if (params.get("start")) {
    const verifier = createCodeVerifier();
    const res = NextResponse.redirect(buildAuthorizationUrl(`${origin(request)}${CALLBACK_PATH}`, verifier));
    res.cookies.set(PKCE_COOKIE, verifier, {
      httpOnly: true,
      secure: origin(request).startsWith("https://"),
      sameSite: "lax",
      path: CALLBACK_PATH,
      maxAge: PKCE_MAX_AGE_SECONDS,
    });
    return res;
  }

  const code = params.get("code");
  const verifier = request.cookies.get(PKCE_COOKIE)?.value;
  if (!code) return back(request, "/admin/providers", params.get("error") || "OpenRouter tidak mengirim kode otorisasi.");
  if (!verifier) return back(request, "/admin/providers", "Sesi otorisasi habis (10 menit) atau cookie hilang. Mulai lagi dari tombol Hubungkan OpenRouter.");

  try {
    const { supabase, user } = await assertAdmin();
    const key = await exchangeCodeForKey(code, verifier, fetch, AbortSignal.timeout(15_000));

    const { data: existing } = await supabase.from("ai_providers").select("id").eq("base_url", OPENROUTER_BASE_URL).limit(1).maybeSingle();
    const row = { api_key_encrypted: encryptSecret(key), api_key_hint: maskSecret(key), is_active: true, updated_at: new Date().toISOString() };
    let providerId = existing?.id as string | undefined;
    if (providerId) {
      const { error } = await supabase.from("ai_providers").update(row).eq("id", providerId);
      if (error) throw new Error(error.message);
    } else {
      const { data, error } = await supabase
        .from("ai_providers")
        .insert({ ...row, name: "OpenRouter", type: "openai_compatible", base_url: OPENROUTER_BASE_URL, allow_private_network: false })
        .select("id")
        .single();
      if (error || !data) throw new Error(error?.message || "Gagal menyimpan provider.");
      providerId = data.id as string;
    }
    await logAdminAction({ actorId: user.id, action: existing ? "provider.oauth_reconnect" : "provider.oauth_connect", target: providerId, after: { provider: "OpenRouter", via: "oauth-pkce" } });
    invalidateAIRegistryCache();
    // Model diambil otomatis: tab Model membuka panel impor untuk provider ini.
    return back(request, `/admin/models?import=${providerId}`);
  } catch (error) {
    return back(request, "/admin/providers", toErrorMessage(error));
  }
}
