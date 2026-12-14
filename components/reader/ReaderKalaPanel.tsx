"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MessageSquareQuote, Minimize2, X } from "lucide-react";
import { IconButton } from "@/components/ui/Tip";
import ChatPanel from "@/components/kala-chat/ChatPanel";
import type { KalaStarter } from "@/lib/kala-starters";

const starters: KalaStarter[] = [
  { id: "reader-meaning", category: "bacaan", min: "A1", max: "C2", text: "Bantu aku memahami paragraf yang sedang kubaca." },
  { id: "reader-character", category: "bacaan", min: "A1", max: "C2", text: "Apa yang sedang dialami tokoh dalam bagian ini?" },
  { id: "reader-language", category: "bacaan", min: "A1", max: "C2", text: "Jelaskan ungkapan penting dalam bagian ini." },
];

/** Keep ChatPanel mounted while closed or minimized so the current chat survives. */
export default function ReaderKalaPanel({ textId, title, getPassage, open, onClose }: { textId: string; title: string; getPassage: () => string; open: boolean; onClose: () => void }) {
  const [minimized, setMinimized] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    panel.current?.focus();
    return () => { if (previous instanceof HTMLElement && previous.isConnected) previous.focus(); };
  }, [open]);
  return <div data-no-lookup hidden={!open}>
    {minimized && <IconButton onClick={() => setMinimized(false)} tip="Buka Tanya Kala" className="fixed bottom-24 right-4 z-[100] min-h-11 min-w-11 rounded-full bg-brand-solid p-4 text-on-brand"><MessageSquareQuote className="h-6 w-6" /></IconButton>}
    <div ref={panel} tabIndex={-1} role="dialog" aria-label="Tanya Kala" hidden={minimized} style={minimized ? { display: "none" } : undefined} className="fixed bottom-4 right-4 left-4 md:left-auto md:bottom-8 md:right-8 md:w-[450px] h-[75dvh] max-h-[800px] rounded-card border border-border bg-card text-foreground shadow-lg z-[100] flex flex-col overflow-hidden">
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border p-4">
        <div className="min-w-0"><h2 className="font-serif text-xl font-bold">Tanya Kala</h2><p className="truncate text-xs text-muted-foreground">Membahas: {title}</p><Link href="/lingowise" className="inline-flex min-h-11 items-center text-sm underline">Buka riwayat</Link></div>
        <div className="flex shrink-0"><IconButton onClick={() => setMinimized(true)} tip="Kecilkan Tanya Kala" className="min-h-11 min-w-11 p-2"><Minimize2 size={18} /></IconButton><IconButton onClick={onClose} tip="Tutup Tanya Kala" className="min-h-11 min-w-11 p-2"><X size={20} /></IconButton></div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto p-4"><ChatPanel compact initialContext={`teks:${textId}`} getPassage={getPassage} starters={starters} storageKey="kala-reader-starters" /></div>
    </div>
  </div>;
}
