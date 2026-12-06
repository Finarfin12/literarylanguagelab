"use client";
import { Button } from "@/components/ui/primitives";
import { useEffect, useRef } from "react";
export default function Composer({ value, onChange, busy, send, stop, focusOnMount = false }: { value: string; onChange: (s: string) => void; busy: boolean; send: () => void; stop: () => void; focusOnMount?: boolean }) {
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (focusOnMount) input.current?.focus(); }, [focusOnMount]);
  return <form onSubmit={e => { e.preventDefault(); send(); }} className="mt-5 border-t border-border pt-4">
    <label htmlFor="kala-message" className="block font-medium mb-2">Pesan untuk Kala</label>
    <textarea ref={input} id="kala-message" rows={3} maxLength={2000} value={value} onChange={e => onChange(e.target.value)} disabled={busy} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (!busy) send(); } }} className="w-full rounded-control border border-border bg-background p-3 focus-visible:outline-2 focus-visible:outline-brand" placeholder="Tanya soal bahasa, bacaan, atau terjemahan…" />
    <div className="flex items-center justify-between gap-3 mt-2"><p className="text-xs text-muted-foreground">{value.length}/2.000 · Shift+Enter untuk baris baru</p>{busy ? <Button type="button" variant="secondary" onClick={stop}>Berhenti</Button> : <Button type="submit" disabled={!value.trim()}>Kirim</Button>}</div>
  </form>;
}
