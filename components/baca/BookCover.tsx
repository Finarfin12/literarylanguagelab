"use client";

import { useState } from "react";
import { BookSpine } from "@/components/ui/primitives";

/**
 * Sampul buku berukuran tetap (tata letak tidak lompat), dimuat malas, alt = judul. Gagal atau 404 atau tanpa URL: BookSpine berjudul.
 * `size`: "sm" (w-14, rak) atau "md" (w-20, kartu hasil).
 */
export default function BookCover({ title, subtitle, coverUrl, size = "md" }: { title: string; subtitle?: string | null; coverUrl?: string | null; size?: "sm" | "md" }) {
  const [failed, setFailed] = useState(false);
  const spine = size === "sm" ? "w-14" : "w-20";
  if (!coverUrl || failed) return <BookSpine title={title} subtitle={subtitle ?? undefined} className={spine} />;
  const box = size === "sm" ? "w-14 h-[84px]" : "w-20 h-28";
  // eslint-disable-next-line @next/next/no-img-element -- sampul dari sumber luar (Gutenberg, Internet Archive, OpenLibrary); onError memakai BookSpine
  return <img src={coverUrl} alt={title} loading="lazy" decoding="async" onError={() => setFailed(true)} className={`${box} object-cover rounded-md shrink-0 bg-muted`} />;
}
