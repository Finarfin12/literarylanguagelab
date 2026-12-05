"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Tombol Salin (K19): menyalin judul dan isi pelajaran sebagai teks polos. */
export default function CopyLessonButton({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "ok" | "error">("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("ok");
    } catch {
      setState("error");
    }
    setTimeout(() => setState("idle"), 2200);
  };
  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-2 min-h-[44px] px-3 rounded-control border border-border bg-card text-sm font-semibold text-foreground hover:bg-muted"
    >
      {state === "ok" ? <Check className="w-4 h-4 text-brand-ink" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
      <span aria-live="polite">{state === "ok" ? "Tersalin" : state === "error" ? "Gagal menyalin" : "Salin"}</span>
    </button>
  );
}
