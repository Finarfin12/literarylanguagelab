"use client";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { createSyntaxSession, syntaxSummary } from "@/lib/reader/syntax-session";

const ROLE_STYLE = {
  Subject: "bg-blue-500/30 border-b-2 border-blue-500 rounded-sm",
  Verb: "bg-red-500/30 border-b-2 border-red-500 rounded-sm",
  Object: "bg-amber-500/30 border-b-2 border-amber-500 rounded-sm",
  Complement: "bg-cyan-500/30 border-b-2 border-cyan-600 dark:border-cyan-300 rounded-sm",
  Modifier: "bg-emerald-500/30 border-b-2 border-emerald-500 rounded-sm",
  Connector: "bg-violet-500/30 border-b-2 border-violet-500 rounded-sm", Other: "",
};
const LEGEND = [["Subject", "Subjek"], ["Verb", "Predikat"], ["Object", "Objek"], ["Complement", "Pelengkap"], ["Modifier", "Penjelas"], ["Connector", "Penghubung"]] as const;

export default function SyntaxAnalysis({ text, active }: { text: string; active: boolean }) {
  const session = useMemo(() => createSyntaxSession(text), [text]);
  const state = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot);
  useEffect(() => {
    if (active) void session.start();
    return () => session.cancel();
  }, [active, session]);
  const summary = syntaxSummary(state);
  return <div data-syntax-analysis>
    {active && <div data-no-lookup data-reader-status data-syntax-state={summary.kind} className="not-prose mb-3 border border-border rounded-control px-3 py-2 text-sm leading-snug font-sans text-left whitespace-normal tracking-normal text-muted-foreground [text-indent:0] [&_p]:!m-0 [&_p]:!text-left [&_p]:![text-indent:0] [&_ul]:!mb-0 select-none" onClick={e => e.stopPropagation()} onMouseUp={e => e.stopPropagation()}>
      <ul aria-label="Legenda warna" className="m-0 mb-1 p-0 list-none flex flex-wrap gap-x-3 gap-y-1 text-xs text-foreground">
        {LEGEND.map(([role, label]) => <li key={role} className="m-0 p-0"><span className={`px-1 ${ROLE_STYLE[role]}`}>{label}</span></li>)}
      </ul>
      <p role="status" aria-live="polite" aria-atomic="true">{summary.label}</p>
      {state.parts.some(p => p.error) && <ul className="mt-1 text-danger">
        {state.parts.map((p, i) => p.error ? <li key={p.start}>Bagian {i + 1}: {p.error}</li> : null)}
      </ul>}
      {summary.limited > 0 && summary.kind !== "limited" && <p>Analisis terbatas pada {summary.limited} bagian karena token tidak cocok.</p>}
      {summary.canRetry && <button type="button" onClick={() => void session.retry()} className="mt-2 min-h-11 px-3 rounded-control border border-border hover:bg-muted focus-visible:outline-2">Coba lagi bagian gagal atau terbatas</button>}
    </div>}
    <div data-syntax-source className="whitespace-pre-wrap text-foreground">
      {state.parts.map(p => <span key={p.start}>{active && p.tokens && (p.status === "success" || p.status === "limited")
        ? p.tokens.map((token, i) => <span key={i} className={ROLE_STYLE[token.role]}>{token.word}</span>) : p.text}</span>)}
    </div>
  </div>;
}
