"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { mayRetry, type ReaderLoadError } from "@/lib/reader-load-error";

export default function BookLoadStatus({ loading, error, onRetry }: {
  loading: boolean; error: ReaderLoadError | null; onRetry: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (error && !loading) heading.current?.focus(); }, [error, loading]);
  useEffect(() => {
    if (!error?.retryAt || loading || now >= error.retryAt) return;
    const remaining = Math.max(0, error.retryAt - Date.now());
    const timer = setTimeout(() => setNow(Date.now()), Math.min(1000, remaining));
    return () => clearTimeout(timer);
  }, [error, loading, now]);
  if (loading) return <div role="status" aria-live="polite" aria-busy="true" className="min-h-[80vh] flex flex-col justify-center items-center gap-4 p-4 text-center">
    <Loader2 aria-hidden="true" className="w-12 h-12 text-foreground animate-spin" />
    <p className="text-muted-foreground font-serif">Sedang memuat teks buku...</p>
  </div>;
  if (!error) return null;
  const current = now;
  const seconds = error.retryAt ? Math.max(0, Math.ceil((error.retryAt - current) / 1000)) : 0;
  return <div className="p-4 md:p-8 max-w-4xl mx-auto text-center py-20">
    <h2 ref={heading} tabIndex={-1} className="text-2xl font-bold text-foreground mb-2 outline-none">Buku belum dapat dimuat</h2>
    <p role="alert" className="text-muted-foreground">{error.message}</p>
    {error.canRetry && <div className="mt-6">
      <button type="button" disabled={!mayRetry(error, false, current)} onClick={onRetry}
        className="min-h-11 px-5 py-3 rounded-control bg-brand-solid text-on-brand font-semibold disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-ink">
        Coba lagi{seconds > 0 ? ` (${seconds} dtk)` : ""}
      </button>
      {error.retryAt === null && ["UPSTREAM_RATE_LIMITED", "RATE_LIMITED"].includes(error.code) && <p className="mt-2 text-sm text-muted-foreground">Waktu tunggu belum tersedia. Buka kembali buku ini nanti.</p>}
    </div>}
    <Link href="/baca" className="mt-6 min-h-11 inline-flex items-center gap-2 text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-4">
      <ArrowLeft aria-hidden="true" className="w-4 h-4" /> Kembali ke Pencarian
    </Link>
  </div>;
}
