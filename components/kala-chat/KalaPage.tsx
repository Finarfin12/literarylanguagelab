"use client";
import Link from "next/link";
import ChatPanel from "./ChatPanel";
import LingoWiseClient from "@/components/lingowise/LingoWiseClient";
export default function KalaPage({ tab, context, initialDraft, focusComposer = false }: { tab?: string; context?: string; initialDraft?: string; focusComposer?: boolean }) {
  const tools = tab === "alat";
  return <div className="p-4 pb-24 md:p-8 md:pb-24 lg:pb-8 max-w-6xl mx-auto min-h-full"><h1 className="text-[28px] md:text-4xl font-serif font-medium">Tanya Kala</h1><nav aria-label="Bagian Tanya Kala" className="flex gap-6 border-b border-border mt-5 mb-6">{[{ name: "Ngobrol", href: "/lingowise", active: !tools }, { name: "Alat analisis", href: "/lingowise?tab=alat", active: tools }].map(t => <Link key={t.name} href={t.href} aria-current={t.active ? "page" : undefined} className={`min-h-11 py-3 border-b-2 ${t.active ? "border-brand text-brand-ink" : "border-transparent text-muted-foreground"}`}>{t.name}</Link>)}</nav>{tools ? <><p className="text-muted-foreground mb-6">Tempel teks Inggris, lalu pilih alat untuk membedahnya.</p><LingoWiseClient /></> : <ChatPanel key={JSON.stringify([context, initialDraft, focusComposer])} initialContext={context} initialDraft={initialDraft} focusComposer={focusComposer} />}</div>;
}
