// GET /oauth/authorize: halaman izin untuk aplikasi AI yang ingin memakai MCP admin (OAuth 2.1 + PKCE).
// Belum login -> /login?next=...; bukan admin -> penolakan tanpa kode; client_id atau alamat kembali tidak valid -> galat tanpa redirect.

import { notFound, redirect } from "next/navigation";
import { Plug, ShieldAlert } from "lucide-react";
import { getServiceClient } from "@/lib/ai/admin-client";
import { evaluateConsent, paramsFrom, PARAM_KEYS } from "@/lib/mcp/oauth-consent";
import { decide } from "./actions";
import { requestOrigin, sessionUser } from "./session";
import { MCP_OAUTH_ENABLED } from "@/lib/mcp/oauth";

export const dynamic = "force-dynamic";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center p-4 bg-background">
      <div className="w-full max-w-md rounded-card bg-card p-6 md:p-8 border border-border space-y-5">{children}</div>
    </main>
  );
}

export default async function AuthorizePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!MCP_OAUTH_ENABLED) notFound();
  const raw = await searchParams;
  const params = paramsFrom(raw);
  const info = await requestOrigin();
  const supabase = getServiceClient();
  if (!info || !supabase) {
    return (
      <Shell>
        <ShieldAlert className="w-10 h-10 text-danger" aria-hidden />
        <h1 className="text-2xl font-serif font-medium text-foreground">Server belum siap</h1>
        <p className="text-muted-foreground">Halaman izin tidak tersedia di alamat ini.</p>
      </Shell>
    );
  }
  const view = await evaluateConsent(supabase, params, info, await sessionUser());
  if (view.kind === "login") redirect(`/login?next=${encodeURIComponent(view.next)}`);
  if (view.kind === "redirect") redirect(view.to);
  if (view.kind === "error") {
    return (
      <Shell>
        <ShieldAlert className="w-10 h-10 text-danger" aria-hidden />
        <h1 className="text-2xl font-serif font-medium text-foreground">Permintaan tidak valid</h1>
        <p className="text-muted-foreground">{view.message}</p>
      </Shell>
    );
  }
  if (view.kind === "forbidden") {
    return (
      <Shell>
        <ShieldAlert className="w-10 h-10 text-danger" aria-hidden />
        <h1 className="text-2xl font-serif font-medium text-foreground">Akun ini tidak punya akses admin</h1>
        <p className="text-muted-foreground">Hanya administrator yang bisa menghubungkan aplikasi AI ke MCP admin. Tidak ada izin yang diberikan.</p>
      </Shell>
    );
  }
  return (
    <Shell>
      <div className="flex items-center gap-3">
        <span className="w-11 h-11 rounded-control bg-brand-tint text-brand-ink flex items-center justify-center"><Plug className="w-6 h-6" aria-hidden /></span>
        <h1 className="text-2xl font-serif font-medium text-foreground leading-tight">Izinkan {view.clientName}?</h1>
      </div>
      <p className="text-muted-foreground text-sm">
        Aplikasi ini ingin terhubung ke MCP admin Literary Language Lab atas nama Anda. Setelah Anda mengizinkan, ia kembali ke <strong className="text-foreground break-all">{view.destination}</strong>.
      </p>
      <form action={decide} className="space-y-4">
        {PARAM_KEYS.map((k) => {
          const v = (params as Record<string, string | undefined>)[k];
          return v === undefined ? null : <input key={k} type="hidden" name={k} value={v} />;
        })}
        <ul className="text-sm text-foreground space-y-2 border border-border rounded-control p-3 bg-background">
          <li>Membaca data admin: konten, AI, pengguna, dan pemakaian.</li>
          {view.asksWrite && (
            <li>
              <label className="flex items-start gap-2 cursor-pointer">
                <input type="checkbox" name="allow_write" defaultChecked className="mt-1 w-4 h-4 accent-[var(--brand)]" />
                <span>Izinkan mengubah data</span>
              </label>
            </li>
          )}
        </ul>
        <p className="text-xs text-muted-foreground">Izin bisa dicabut kapan saja di Admin → MCP. Izinkan hanya aplikasi yang Anda kenal.</p>
        <div className="grid grid-cols-2 gap-3">
          <button type="submit" name="decision" value="deny" className="min-h-11 rounded-control border border-border bg-muted text-foreground font-semibold px-4 py-2 hover:bg-muted/80">Tolak</button>
          <button type="submit" name="decision" value="allow" className="min-h-11 rounded-control bg-brand-solid text-on-brand font-bold px-4 py-2 hover:bg-brand-hover">Izinkan</button>
        </div>
      </form>
    </Shell>
  );
}
