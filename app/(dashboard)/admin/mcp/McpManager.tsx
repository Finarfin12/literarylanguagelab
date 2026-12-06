"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { Copy, Check, KeyRound, Loader2, Plug, Trash2 } from "lucide-react";
import { buildExamples, buildOAuthExamples, TOKEN_PLACEHOLDER } from "@/lib/mcp/config-examples";
import { createMcpToken, revokeAllMcpGrants, revokeMcpGrant, revokeMcpToken } from "./actions";
import { buttonClass, inputClass, Notice } from "../_lib/ui";

export interface TokenView {
  id: string;
  name: string;
  hint: string | null;
  expiresAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}
export interface GrantView {
  id: string;
  clientName: string;
  canWrite: boolean;
  lastUsedAt: string | null;
  createdAt: string;
}
export interface AuditView {
  id: number;
  source: string;
  tool: string;
  args: string;
  status: string;
  error: string | null;
  createdAt: string;
}

const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "belum pernah");

function CopyBlock({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <div className="border border-border rounded-control overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-1 bg-muted/40">
        <span className="text-sm font-bold text-foreground">{label}</span>
        <button type="button" onClick={copy} className={`${buttonClass} bg-muted text-foreground hover:bg-muted/80`} aria-label={`Salin ${label}`}>
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? "Tersalin" : "Salin"}
        </button>
      </div>
      <pre className="p-3 text-xs overflow-x-auto whitespace-pre-wrap break-all bg-card text-foreground">{text}</pre>
    </div>
  );
}

function status(t: TokenView): { label: string; tone: string } {
  if (t.revokedAt) return { label: "Dicabut", tone: "bg-muted text-muted-foreground" };
  if (new Date(t.expiresAt) <= new Date()) return { label: "Kedaluwarsa", tone: "bg-muted text-muted-foreground" };
  return { label: "Aktif", tone: "bg-brand-tint text-brand-ink" };
}

export default function McpManager({ url, tokens, audit, grants, oauthEnabled, oauthMissing }: { url: string; tokens: TokenView[]; audit: AuditView[]; grants: GrantView[]; oauthEnabled: boolean; oauthMissing: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [days, setDays] = useState(90);
  // Token mentah hanya hidup di memori halaman ini; hilang saat halaman dimuat ulang.
  const [fresh, setFresh] = useState<string | null>(null);
  const examples = buildExamples(url, fresh ?? TOKEN_PLACEHOLDER);
  const oauthExamples = buildOAuthExamples(url);

  const create = () => {
    startTransition(async () => {
      const res = await createMcpToken(name, days);
      if (!res.ok) {
        Swal.fire("Gagal", res.error, "error");
        return;
      }
      setFresh(res.data!.token);
      setName("");
      router.refresh();
    });
  };

  const revoke = async (t: TokenView) => {
    const ok = await Swal.fire({
      title: `Cabut token "${t.name}"?`,
      text: "Klien yang memakainya langsung ditolak. Tindakan ini tidak bisa dibatalkan.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      confirmButtonText: "Ya, cabut",
      cancelButtonText: "Batal",
    });
    if (!ok.isConfirmed) return;
    const res = await revokeMcpToken(t.id);
    if (!res.ok) Swal.fire("Gagal", res.error, "error");
    else router.refresh();
  };

  const revokeGrant = async (g: GrantView) => {
    const ok = await Swal.fire({
      title: `Cabut akses ${g.clientName}?`,
      text: "Aplikasi ini langsung ditolak pada panggilan berikutnya. Untuk menyambung lagi, login dan Izinkan ulang dari aplikasinya.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      confirmButtonText: "Ya, cabut",
      cancelButtonText: "Batal",
    });
    if (!ok.isConfirmed) return;
    const res = await revokeMcpGrant(g.id);
    if (!res.ok) Swal.fire("Gagal", res.error, "error");
    else router.refresh();
  };

  const revokeAll = async () => {
    const ok = await Swal.fire({
      title: "Cabut semua aplikasi terhubung?",
      text: `${grants.length} aplikasi langsung ditolak. Token manual tidak terpengaruh.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      confirmButtonText: "Ya, cabut semua",
      cancelButtonText: "Batal",
    });
    if (!ok.isConfirmed) return;
    const res = await revokeAllMcpGrants();
    if (!res.ok) Swal.fire("Gagal", res.error, "error");
    else router.refresh();
  };

  return (
    <div className="space-y-8">
      {/* 1. Hubungkan aplikasi AI */}
      <section className="space-y-3" aria-labelledby="mcp-connect-heading">
        <h2 id="mcp-connect-heading" className="font-bold text-foreground text-lg">
          Hubungkan aplikasi AI
        </h2>
        {oauthEnabled ? (
          <>
            <p className="text-sm text-muted-foreground">Tempel URL ini di aplikasi AI, lalu login dan izinkan. Tidak ada token yang perlu disalin.</p>
            <CopyBlock label="URL server MCP" text={url} />
            <CopyBlock label="Claude Code" text={oauthExamples.claudeCode} />
            <CopyBlock label="Claude Desktop dan claude.ai" text={oauthExamples.claudeDesktop} />
            <CopyBlock label="Codex" text={oauthExamples.codex} />
            <p className="text-xs text-muted-foreground">
              Hanya akun admin yang bisa mengizinkan. Halaman izin menampilkan nama aplikasi dan alamat tujuannya; izin baca dan izin mengubah data bisa dipilih terpisah.
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Sambungan lewat login dimatikan di server ini. Pakai token manual di bawah.</p>
        )}
      </section>

      {/* 2. Aplikasi terhubung */}
      {oauthEnabled && (
        <section className="bg-card border border-border rounded-card p-4 md:p-5 space-y-4" aria-labelledby="mcp-grants-heading">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="mcp-grants-heading" className="font-bold text-foreground text-lg">
              Aplikasi terhubung
            </h2>
            {grants.length > 0 && (
              <button type="button" onClick={revokeAll} className={`${buttonClass} bg-danger-tint text-danger hover:bg-danger-tint`}>
                <Trash2 className="w-4 h-4" /> Cabut semua
              </button>
            )}
          </div>
          {oauthMissing ? (
            <Notice tone="error">
              <p className="font-bold">Migrasi belum dijalankan.</p>
              <p>
                Jalankan <code>supabase/migrations/0034_mcp_oauth.sql</code> di Supabase SQL Editor agar sambungan lewat login aktif. Token manual tetap berfungsi.
              </p>
            </Notice>
          ) : (
            <ul className="divide-y divide-border" aria-label="Aplikasi terhubung">
              {grants.map((g) => (
                <li key={g.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-foreground flex items-center gap-2">
                      <Plug className="w-4 h-4 text-brand-ink shrink-0" aria-hidden /> <span className="break-words">{g.clientName}</span>
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {g.canWrite ? "Membaca dan mengubah data" : "Membaca saja"} · Terakhir dipakai {fmt(g.lastUsedAt)} · Terhubung {fmt(g.createdAt)}
                    </p>
                  </div>
                  <button type="button" onClick={() => revokeGrant(g)} className={`${buttonClass} bg-danger-tint text-danger hover:bg-danger-tint`} aria-label={`Cabut ${g.clientName}`}>
                    <Trash2 className="w-4 h-4" /> Cabut
                  </button>
                </li>
              ))}
              {grants.length === 0 && <li className="py-3 text-sm text-muted-foreground">Belum ada aplikasi yang terhubung.</li>}
            </ul>
          )}
        </section>
      )}

      {/* 3. Token manual */}
      <section className="bg-card border border-border rounded-card p-4 md:p-5 space-y-4" aria-labelledby="mcp-token-heading">
        <h2 id="mcp-token-heading" className="font-bold text-foreground text-lg">
          Token manual
        </h2>
        <p className="text-sm text-muted-foreground">
          Untuk skrip dan aplikasi yang tidak mendukung login. Token memberi akses admin penuh ke alat MCP (konten, AI, pengguna) atas nama Anda. Simpan seperti kata sandi. Hanya hash-nya yang disimpan di server, jadi token tidak bisa ditampilkan lagi.
        </p>

        {fresh && (
          <div className="border border-brand/40 bg-brand-tint rounded-control p-4 space-y-2" role="status">
            <p className="font-bold text-brand-ink flex items-center gap-2">
              <KeyRound className="w-4 h-4" /> Token baru, tampil sekali ini saja
            </p>
            <CopyBlock label="Token" text={fresh} />
            <p className="text-xs text-muted-foreground">Contoh konfigurasi di bawah sudah memakai token ini sampai halaman dimuat ulang.</p>
            <button type="button" onClick={() => setFresh(null)} className={`${buttonClass} bg-muted text-foreground hover:bg-muted/80`}>
              Sudah saya simpan
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr_auto] gap-3 md:items-end">
          <label className="space-y-1 block">
            <span className="text-sm font-medium">Nama token</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Skrip laporan mingguan" className={inputClass} />
          </label>
          <label className="space-y-1 block">
            <span className="text-sm font-medium">Berlaku</span>
            <select value={days} onChange={(e) => setDays(Number(e.target.value))} className={inputClass} aria-label="Masa berlaku">
              <option value={7}>7 hari</option>
              <option value={30}>30 hari</option>
              <option value={90}>90 hari</option>
              <option value={365}>1 tahun</option>
            </select>
          </label>
          <button type="button" onClick={create} disabled={pending || !name.trim()} className={`${buttonClass} bg-brand-solid text-on-brand`}>
            {pending && <Loader2 className="w-4 h-4 animate-spin" />} Buat token
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="text-left text-muted-foreground border-b border-border">
                <th className="py-2 pr-3 font-medium">Nama</th>
                <th className="py-2 pr-3 font-medium">Status</th>
                <th className="py-2 pr-3 font-medium">Berlaku sampai</th>
                <th className="py-2 pr-3 font-medium">Terakhir dipakai</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {tokens.map((t) => {
                const st = status(t);
                const active = st.label === "Aktif";
                return (
                  <tr key={t.id} className="border-b border-border/60">
                    <td className="py-2 pr-3 text-foreground">
                      {t.name} {t.hint && <span className="text-muted-foreground">…{t.hint}</span>}
                    </td>
                    <td className="py-2 pr-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded ${st.tone}`}>{st.label}</span>
                    </td>
                    <td className="py-2 pr-3 text-muted-foreground">{fmt(t.expiresAt)}</td>
                    <td className="py-2 pr-3 text-muted-foreground">{fmt(t.lastUsedAt)}</td>
                    <td className="py-2 text-right">
                      {active && (
                        <button type="button" onClick={() => revoke(t)} className={`${buttonClass} bg-danger-tint text-danger hover:bg-danger-tint`} aria-label={`Cabut token ${t.name}`}>
                          <Trash2 className="w-4 h-4" /> Cabut
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {tokens.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-4 text-muted-foreground">
                    Belum ada token.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <h3 className="font-bold text-foreground pt-2">Konfigurasi dengan token</h3>
        <p className="text-sm text-muted-foreground">
          Alamat server: <code className="break-all">{url}</code>. Ganti <code>{TOKEN_PLACEHOLDER}</code> dengan token Anda (otomatis terisi setelah token dibuat di halaman ini).
        </p>
        <CopyBlock label="Claude Code" text={examples.claudeCode} />
        <CopyBlock label="Claude Desktop (claude_desktop_config.json, lewat mcp-remote)" text={examples.claudeDesktop} />
        <CopyBlock label="Codex" text={examples.codex} />
        <CopyBlock label="Klien MCP lain (HTTP)" text={examples.generic} />
        <CopyBlock label="Uji dengan curl" text={examples.curl} />
        <p className="text-xs text-muted-foreground">
          Keamanan: tidak ada alat yang bisa membaca atau mengubah API key provider (kunci hanya lewat halaman Provider AI), tidak ada penghapusan akun, dan penghapusan konten berarti diarsipkan kecuali <code>delete_text</code> dengan konfirmasi. Setiap panggilan dicatat di bawah.
        </p>
      </section>

      {/* 4. Riwayat panggilan */}
      <section className="space-y-3" aria-labelledby="mcp-audit-heading">
        <h2 id="mcp-audit-heading" className="font-bold text-foreground text-lg">
          Riwayat panggilan (100 terakhir)
        </h2>
        <div className="overflow-x-auto bg-card border border-border rounded-card">
          <table className="w-full text-sm min-w-[720px]">
            <thead>
              <tr className="text-left text-muted-foreground border-b border-border">
                <th className="py-2 px-3 font-medium">Waktu</th>
                <th className="py-2 pr-3 font-medium">Sumber</th>
                <th className="py-2 pr-3 font-medium">Alat</th>
                <th className="py-2 pr-3 font-medium">Hasil</th>
                <th className="py-2 pr-3 font-medium">Argumen (ringkas)</th>
              </tr>
            </thead>
            <tbody>
              {audit.map((a) => (
                <tr key={a.id} className="border-b border-border/60 align-top">
                  <td className="py-2 px-3 text-muted-foreground whitespace-nowrap">{fmt(a.createdAt)}</td>
                  <td className="py-2 pr-3 text-muted-foreground text-xs">{a.source}</td>
                  <td className="py-2 pr-3 text-foreground font-mono text-xs">{a.tool}</td>
                  <td className="py-2 pr-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded ${a.status === "ok" ? "bg-brand-tint text-brand-ink" : "bg-danger-tint text-danger"}`}>{a.status === "ok" ? "Berhasil" : a.status === "denied" ? "Ditolak" : "Galat"}</span>
                  </td>
                  <td className="py-2 pr-3 text-xs text-muted-foreground break-all">{a.error ?? a.args}</td>
                </tr>
              ))}
              {audit.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-4 px-3 text-muted-foreground">
                    Belum ada panggilan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
