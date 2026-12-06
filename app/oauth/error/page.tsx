import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export const dynamic = "force-dynamic";

const MESSAGES: Record<string, string> = {
  forbidden: "Akun ini tidak punya akses admin.",
  rate: "Terlalu banyak percobaan. Coba lagi dalam semenit.",
  server: "Server belum siap menerima izin. Hubungi admin aplikasi.",
  invalid: "Permintaan izin tidak valid. Mulai lagi dari aplikasi AI Anda.",
};

export default async function OAuthErrorPage({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const { reason } = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center p-4 bg-background">
      <div className="w-full max-w-md rounded-card bg-card p-6 md:p-8 border border-border text-center space-y-4">
        <ShieldAlert className="w-10 h-10 text-danger mx-auto" aria-hidden />
        <h1 className="text-2xl font-serif font-medium text-foreground">Izin tidak diberikan</h1>
        <p className="text-muted-foreground">{MESSAGES[reason ?? ""] ?? MESSAGES.invalid}</p>
        <Link href="/dashboard" className="inline-block font-semibold text-brand-ink hover:underline">Kembali ke aplikasi</Link>
      </div>
    </main>
  );
}