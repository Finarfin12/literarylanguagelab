"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import KalaAnimated from "@/components/illustrations/KalaAnimated";
import { createClient } from "@/utils/supabase/client";
import type { KalaContext, KalaMessage, KalaState } from "@/lib/kala-chat";
import MessageBubble from "./MessageBubble";
import Composer from "./Composer";
import StarterPrompts from "./StarterPrompts";
import ChatHistory, { type ChatSummary } from "./ChatHistory";

import { kalaDraft } from "@/lib/kala-entry";
import { KALA_GREETINGS, pickGreeting, type KalaStarter } from "@/lib/kala-starters";

type DisplayMessage = KalaMessage & { error?: boolean };
export default function ChatPanel({ initialContext, initialDraft, focusComposer = false, starters, storageKey, compact = false, getPassage }: { compact?: boolean; getPassage?: () => string; initialContext?: string; initialDraft?: string; focusComposer?: boolean; starters: KalaStarter[]; storageKey: string }) {
  const [greeting, setGreeting] = useState(KALA_GREETINGS[0]);
  useEffect(() => { void Promise.resolve().then(() => setGreeting(pickGreeting(new Date().getHours()))); }, []);
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [input, setInput] = useState(() => kalaDraft(initialDraft));
  const [state, setState] = useState<KalaState>("idle");
  const [context, setContext] = useState<KalaContext | null>(null);
  const [contextKey, setContextKey] = useState<string | null>(initialContext || null);
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [chatId, setChatId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [animations, setAnimations] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const answering = useRef<ReturnType<typeof setTimeout> | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const historyDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (historyOpen) historyDialog.current?.showModal();
    else historyDialog.current?.close();
  }, [historyOpen]);
  const reload = useCallback(async () => {
    try {
      const response = await fetch("/api/kala/chat"); const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setChats(data.chats);
      if (data.sessionOnly) setNotice("Riwayat belum tersedia. Percakapan hanya ada selama halaman ini terbuka.");
    } catch { setNotice("Riwayat belum bisa dimuat. Kamu tetap bisa mencoba bertanya."); }
  }, []);
  useEffect(() => {
    void Promise.resolve().then(reload);
    const supabase = createClient();
    void supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      const { data } = await supabase.from("profiles").select("preferences").eq("id", user.id).maybeSingle();
      setAnimations(data?.preferences?.display?.enable_animations !== false);
    });
    return () => { pending.current?.abort(); if (answering.current) clearTimeout(answering.current); };
  }, [reload]);
  useEffect(() => {
    if (!contextKey) return;
    const controller = new AbortController();
    void fetch(`/api/kala/chat?konteks=${encodeURIComponent(contextKey)}`, { signal: controller.signal }).then(r => r.json()).then(d => { setContext(d.context || null); if (!d.context) setNotice("Konteks tidak tersedia. Kamu bisa bertanya tanpa konteks."); }).catch(() => {});
    return () => controller.abort();
  }, [contextKey]);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [messages, busy]);
  const send = async () => {
    if (!input.trim() || busy || pending.current) return;
    if (answering.current) clearTimeout(answering.current);
    const next: DisplayMessage[] = [...messages, { role: "user", content: input.trim() }];
    setMessages(next); setInput(""); setState("thinking"); setBusy(true);
    const controller = new AbortController(); pending.current = controller;
    try {
      const response = await fetch("/api/kala/chat", { method: "POST", headers: { "Content-Type": "application/json" }, signal: controller.signal, body: JSON.stringify({ messages: next.filter(m => !m.error).slice(-12).map(({ role, content }) => ({ role, content })), chatId, context: contextKey, ...(compact && contextKey?.startsWith("teks:") ? { passage: getPassage?.() } : {}) }) });
      const data = await response.json();
      if (!response.ok) throw new Error(response.status === 429 ? "Batas pertanyaan sementara tercapai. Coba lagi nanti." : data.error || "Kala belum bisa menjawab. Coba lagi.");
      setMessages([...next, { role: "assistant", content: data.reply }]);
      setChatId(data.chatId); setState("answering");
      answering.current = setTimeout(() => setState("idle"), 1800);
      if (data.sessionOnly) setNotice("Riwayat belum tersedia. Percakapan hanya ada selama halaman ini terbuka.");
      else if (data.historyError) setNotice("Jawaban diterima, tetapi riwayat belum tersimpan. Salin jawaban untuk menyimpannya.");
      await reload();
    } catch (e) {
      if (controller.signal.aborted) { setState("idle"); setNotice("Menunggu dihentikan. Pemrosesan di penyedia AI mungkin masih berjalan."); }
      else { setMessages([...next, { role: "assistant", content: e instanceof Error ? e.message : "Kala belum bisa menjawab.", error: true }]); setState("error"); }
    } finally { if (pending.current === controller) { pending.current = null; setBusy(false); } }
  };
  const fresh = () => { if (busy) return; if (answering.current) clearTimeout(answering.current); setMessages([]); setInput(""); setChatId(null); setContext(null); setContextKey(compact ? initialContext || null : null); setState("idle"); setHistoryOpen(false); };
  const open = async (id: string) => {
    if (busy) return;
    try {
      const r = await fetch(`/api/kala/chat?id=${id}`); const d = await r.json(); if (!r.ok) throw new Error(d.error);
      setChatId(id); setInput(""); setMessages(d.messages); setContext(d.context); setContextKey(d.context?.key || null); setState("idle"); setHistoryOpen(false);
    } catch { setNotice("Percakapan belum bisa dibuka."); }
  };
  const remove = async (id: string) => {
    if (busy || !window.confirm("Hapus percakapan ini beserta semua pesannya?")) return;
    try {
      const r = await fetch(`/api/kala/chat?id=${id}`, { method: "DELETE" });
      if (!r.ok) throw new Error();
      if (chatId === id) fresh(); await reload();
    } catch { setNotice("Percakapan belum bisa dihapus."); }
  };
  const history = <ChatHistory chats={chats} current={chatId} fresh={fresh} open={id => void open(id)} remove={id => void remove(id)} />;
  return <div className={compact ? "min-w-0" : "grid lg:grid-cols-[230px_minmax(0,1fr)] gap-6"}>
    {!compact && <aside className="hidden lg:block" aria-label="Riwayat percakapan">{history}</aside>}
    <dialog ref={historyDialog} aria-label="Riwayat percakapan" onCancel={() => setHistoryOpen(false)} onClose={() => setHistoryOpen(false)} className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[80vh] w-full max-w-none overflow-y-auto bg-card text-foreground border-t border-border rounded-t-card p-5 backdrop:bg-black/30"><button className="min-h-11 underline mb-3" onClick={() => setHistoryOpen(false)}>Tutup riwayat</button>{history}</dialog>
    <section className="min-w-0">
      {!compact && <button className="lg:hidden min-h-11 underline mb-3" aria-expanded={historyOpen} onClick={() => setHistoryOpen(!historyOpen)}>{historyOpen ? "Tutup riwayat" : "Riwayat percakapan"}</button>}
      {!compact && <div className="flex flex-col sm:flex-row-reverse items-center sm:justify-between gap-3 mb-5"><KalaAnimated state={state === "idle" && input ? "listening" : state} animations={animations} /><div><h2 className="font-serif text-2xl">Belajar bersama Kala</h2><p className="mt-2 text-muted-foreground">Tanya soal bahasa Inggris, sastra, atau terjemahan. Kita bahas pelan-pelan.</p></div></div>}
      {context && <div className="flex items-center gap-3 bg-brand-tint rounded-control p-3 mb-4"><span className="min-w-0 break-words text-sm">Membahas: {context.title}</span><button className="min-h-11 shrink-0 underline text-sm" onClick={() => { setContext(null); setContextKey(null); }}>Lepas konteks</button></div>}
      {notice && <p role="status" className="mb-4 text-sm text-muted-foreground">{notice}</p>}
      {!messages.length && <><p data-kala-greeting>{compact ? "Ada bagian yang ingin kamu pahami? Kita bahas bacaan ini bersama." : greeting}</p>{compact ? <div className="mt-3 grid gap-2" aria-label="Contoh pertanyaan bacaan">{starters.map(s => <button key={s.id} className="min-h-11 rounded-control border border-border p-3 text-left text-sm" onClick={() => { setInput(s.text); document.getElementById("kala-message")?.focus(); }}>{s.text}</button>)}</div> : <StarterPrompts initialStarters={starters} storageKey={storageKey} choose={s => { setInput(s); setState("listening"); document.getElementById("kala-message")?.focus(); }} />}</>}
      <div role="log" aria-label="Percakapan dengan Kala" aria-live="polite" className="space-y-4 max-h-[55vh] overflow-y-auto py-3">{messages.map((m, i) => <MessageBubble key={i} message={m} error={m.error} />)}{busy && <p role="status" className="text-muted-foreground">Kala sedang berpikir…</p>}<div ref={end} /></div>
      <Composer focusOnMount={focusComposer} value={input} onChange={s => { setInput(s); setState(s ? "listening" : "idle"); }} busy={busy} send={() => void send()} stop={() => pending.current?.abort()} />
      <p className="text-xs text-muted-foreground mt-3">Jawaban AI bisa keliru. Periksa kembali hal yang penting.</p>
    </section>
  </div>;
}
