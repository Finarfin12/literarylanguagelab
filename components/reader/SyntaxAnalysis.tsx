"use client";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { createSyntaxSession, syntaxSummary } from "@/lib/reader/syntax-session";

const ROLE_STYLE = {
  Subject: "bg-blue-500/30 border-b-2 border-blue-500 rounded-sm",
  Verb: "bg-red-500/30 border-b-2 border-red-500 rounded-sm",
  Object: "bg-yellow-500/30 border-b-2 border-yellow-500 rounded-sm", Other: "",
};

export default function SyntaxAnalysis({ text, active }: { text: string; active: boolean }) {
  const session = useMemo(() => createSyntaxSession(text), [text]);
  const state = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot);
  useEffect(() => {
    if (active) void session.start();
    return () => session.cancel();
  }, [active, session]);
  const summary = syntaxSummary(state);
  return <div data-syntax-analysis>
    {active && <div data-no-lookup data-reader-status data-syntax-state={summary.kind} className="not-prose mb-3 border border-border rounded-control p-3 text-sm font-sans text-muted-foreground [text-indent:0] select-none" onClick={e => e.stopPropagation()} onMouseUp={e => e.stopPropagation()}>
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
