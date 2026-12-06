"use client";
import { useEffect, useRef, useState } from "react";
import { RotateCw } from "lucide-react";
import type { KalaStarter } from "@/lib/kala-starters";

export default function StarterPrompts({ choose, initialStarters, storageKey }: { choose: (s: string) => void; initialStarters: KalaStarter[]; storageKey: string }) {
  const [starters, setStarters] = useState(initialStarters);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const current = useRef(initialStarters);
  useEffect(() => {
    // HTML awal dan hidrasi memakai props server. Ganti set yang tersimpan sama
    // sekali saat masuk; tidak ada timer yang mengubah contoh saat dibaca.
    let last: string[] = [];
    try { const value: unknown = JSON.parse(localStorage.getItem(storageKey) || "[]"); if (Array.isArray(value)) last = value.filter((id): id is string => typeof id === "string").slice(0, 8); } catch {}
    const remember = (items: KalaStarter[]) => { try { localStorage.setItem(storageKey, JSON.stringify(items.map(s => s.id))); } catch {} };
    const same = last.length === initialStarters.length && initialStarters.every(s => last.includes(s.id));
    if (!same) { remember(initialStarters); return; }
    const controller = new AbortController();
    void fetch(`/api/kala/starters?exclude=${encodeURIComponent(last.join(","))}`, { cache: "no-store", signal: controller.signal }).then(async r => {
      if (!r.ok) return;
      const data = await r.json();
      if (controller.signal.aborted || data.storageKey !== storageKey) return;
      current.current = data.starters; setStarters(data.starters); remember(data.starters);
    }).catch(() => {});
    return () => controller.abort();
  }, [initialStarters, storageKey]);
  const refresh = async () => {
    if (busy) return;
    setBusy(true); setNotice("");
    try {
      const r = await fetch(`/api/kala/starters?exclude=${encodeURIComponent(current.current.map(s => s.id).join(","))}`, { cache: "no-store" });
      if (!r.ok) throw new Error();
      const data = await r.json();
      if (data.storageKey !== storageKey) { setNotice("Akun berubah. Muat ulang halaman untuk melihat contohmu."); return; }
      current.current = data.starters; setStarters(data.starters);
      try { localStorage.setItem(storageKey, JSON.stringify(data.starters.map((s: KalaStarter) => s.id))); } catch {}
      setNotice("Contoh pertanyaan diperbarui.");
    } catch { setNotice("Contoh belum bisa diganti. Coba lagi."); }
    finally { setBusy(false); }
  };
  return <div className="mt-5">
    <div className="grid sm:grid-cols-2 gap-3" aria-label="Contoh pertanyaan">{starters.map(s => <button data-starter-id={s.id} data-category={s.category} data-personal={s.personal ? "true" : "false"} key={s.id} onClick={() => choose(s.text)} className="min-h-14 rounded-control border border-border bg-card p-4 text-left break-words hover:bg-muted focus-visible:outline-2 focus-visible:outline-brand">{s.text}</button>)}</div>
    <button type="button" onClick={() => void refresh()} aria-disabled={busy} aria-busy={busy} className="mt-2 inline-flex min-h-11 items-center gap-2 px-2 text-sm text-brand-ink aria-disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-brand"><RotateCw size={16} aria-hidden="true" />{busy ? "Memuat contoh…" : "Contoh lain"}</button>
    <p role="status" className="text-sm text-muted-foreground">{notice}</p>
  </div>;
}
