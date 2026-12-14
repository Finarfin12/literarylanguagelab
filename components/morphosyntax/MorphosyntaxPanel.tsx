"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { createClient } from "@/utils/supabase/client";
import { createDetailSession } from "@/lib/morphosyntax/client-session";
import type { AnalysisTree, Language, MorphosyntaxAnalysis, SelectedWord } from "@/lib/morphosyntax/contracts";

const action = "min-h-11 rounded-control border border-border px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand hover:bg-muted disabled:opacity-50";
const roleLabels: Record<string, string> = { subject: "Subjek", predicate: "Predikat", object: "Objek", complement: "Pelengkap", modifier: "Pewatas", agent: "Pelaku", connector: "Penghubung", unknown: "Belum pasti" };

function TreeOutline({ analysis, tree }: { analysis: MorphosyntaxAnalysis; tree: AnalysisTree }) {
  const nodes = new Map(tree.constituents.map(node => [node.id, node]));
  const tokens = new Map(analysis.tokens.map(token => [token.id, token]));
  const render = (id: string): React.ReactNode => {
    const token = tokens.get(id);
    if (token) return <li key={id} className="whitespace-normal py-1"><span className="font-medium">{token.surface}</span> <span className="text-xs text-muted-foreground">{token.partOfSpeech}</span></li>;
    const node = nodes.get(id);
    if (!node) return null;
    return <li key={id}><details open className="py-1"><summary className="min-h-11 cursor-pointer rounded-control px-2 py-2 focus-visible:outline-2 focus-visible:outline-brand"><strong>{node.label}</strong> <span className="text-xs text-muted-foreground">({node.category}) · {tree.roles.filter(role => role.targetId === id).map(role => roleLabels[role.kind]).join(", ")}</span></summary><ul className="ml-4 border-l border-border pl-4">{node.children.map(render)}</ul></details></li>;
  };
  return <div className="max-h-[65dvh] max-w-full overflow-auto rounded-control border border-border p-3" role="region" aria-label="Tree konstituen dan outline teks" tabIndex={0}><ul className="min-w-64">{tree.roots.map(render)}</ul></div>;
}

export function AnalysisPresentation({ analysis, selected, caution = false }: { analysis: MorphosyntaxAnalysis; selected?: SelectedWord; caution?: boolean }) {
  const [showTree, setShowTree] = useState(false);
  const [alternative, setAlternative] = useState(-1);
  const [focusedToken, setFocusedToken] = useState<string | null>(() => analysis.tokens.find(token => selected && token.start <= selected.start && token.end >= selected.end)?.id ?? analysis.tokens.find(token => token.partOfSpeech !== "PUNCT")?.id ?? null);
  const shown = focusedToken ? analysis.tokens.filter(token => token.id === focusedToken) : analysis.tokens;
  const tree = alternative < 0 ? analysis : analysis.alternatives[alternative];
  return <div className="space-y-3 text-sm">
    <p className="text-xs text-muted-foreground">{analysis.origin === "reviewed" ? "Contoh reviewed" : "Analisis generated, belum menjamin ketepatan linguistik"} · {analysis.status === "partial" ? "Analisis terbatas" : "Struktur tersedia"}</p>
    {caution && <p role="note" className="rounded-control bg-muted p-3">Teks asli mengandung koreksi. Struktur ini bersifat terbatas dan tidak menyatakan teks asli sudah benar.</p>}
    <p className="whitespace-pre-wrap break-words rounded-control bg-muted p-3">{analysis.tokens.map((token, index) => <span key={token.id}>{analysis.source.slice(index ? analysis.tokens[index - 1].end : 0, token.start)}<button type="button" onClick={() => setFocusedToken(token.id)} aria-pressed={focusedToken === token.id} className={`inline min-h-11 rounded focus-visible:outline-2 focus-visible:outline-brand ${focusedToken === token.id ? "bg-brand-tint text-brand-ink underline" : "hover:bg-background"}`} title={`${token.start}–${token.end}`}>{token.surface}</button></span>)}{analysis.source.slice(analysis.tokens.at(-1)?.end ?? 0)}</p>
    <button className={action} type="button" onClick={() => setFocusedToken(null)}>Tampilkan semua kata</button>
    <dl className="space-y-3">{shown.map(token => <div key={token.id} className="rounded-control border border-border p-3"><dt className="font-semibold">{token.surface} <span className="font-normal text-muted-foreground">· POS {token.partOfSpeech}</span></dt><dd>Lemma: {token.lemma ?? "belum diketahui"}</dd><dd>Bentuk: {token.morphology.status === "regular" ? token.morphology.parts.map(part => `${part.surface} (${part.kind})`).join(" + ") : token.morphology.status}</dd>{token.morphology.note && <dd>{token.morphology.note}</dd>}<dd>Fitur: {Object.entries(token.features).map(([key, value]) => `${key}: ${value}`).join(", ") || "tidak ditentukan"}</dd></div>)}</dl>
    <div><h4 className="font-semibold">Fungsi dalam klausa</h4><ul className="list-disc space-y-1 pl-5">{tree.roles.map(role => { const node = tree.constituents.find(node => node.id === role.targetId) ?? analysis.tokens.find(token => token.id === role.targetId); return <li key={role.id}>{roleLabels[role.kind]}: {node ? analysis.source.slice(node.start, node.end) : ""}{role.explanation ? ` · ${role.explanation}` : ""}</li>; })}</ul></div>
    {analysis.alternatives.length > 0 && <fieldset className="space-y-2"><legend className="font-semibold">Kemungkinan struktur</legend>{[{ label: "Pembacaan utama" }, ...analysis.alternatives].map((item, index) => <button key={index} className={action} aria-pressed={alternative === index - 1} onClick={() => setAlternative(index - 1)} type="button">{item.label}</button>)}</fieldset>}
    {analysis.groups.map(group => <p key={group.id}><strong>{group.kind}:</strong> {group.lemma}{group.note ? ` · ${group.note}` : ""}</p>)}
    <button type="button" className={action} aria-expanded={showTree} onClick={() => setShowTree(value => !value)}>{showTree ? "Tutup tree" : "Buka tree dan outline"}</button>
    {showTree && <TreeOutline analysis={analysis} tree={tree} />}
    <ul className="space-y-1 text-muted-foreground">{[...analysis.notes, ...(alternative < 0 ? [] : analysis.alternatives[alternative].notes)].map((note, index) => <li key={index}>{note}</li>)}</ul>
  </div>;
}

export default function MorphosyntaxPanel(props: { source: string; language?: Language; selected?: SelectedWord; label?: string; caution?: boolean }) {
  const [language, setLanguage] = useState<Language>(props.language ?? "en");
  return <div data-no-lookup className="min-w-0"><label className="text-xs text-muted-foreground">Bahasa kalimat <select aria-label={`Bahasa ${props.label ?? "analisis"}`} value={language} onChange={event => setLanguage(event.target.value as Language)} className="ml-2 min-h-11 rounded-control border border-border bg-card px-2 text-foreground"><option value="en">English</option><option value="id">Bahasa Indonesia</option></select></label><DetailPanel key={JSON.stringify([props.source, language, props.selected])} {...props} language={language} /></div>;
}
function DetailPanel({ source, language = "en", selected, label = "Bentuk kata dan fungsi", caution }: { source: string; language?: Language; selected?: SelectedWord; label?: string; caution?: boolean }) {
  const session = useMemo(() => createDetailSession(source, language, selected), [source, language, selected]);
  const state = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot);
  useEffect(() => {
    let active = true;
    let authEvent = 0;
    const supabase = createClient();
    const initialEvent = authEvent;
    void supabase.auth.getUser().then(({ data }) => { if (active && initialEvent === authEvent) session.setActor(data.user?.id ?? null); }).catch(() => { if (active) session.setActor(null); });
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, value) => { authEvent++; if (active) session.setActor(value?.user.id ?? null); });
    const clear = () => session.clear();
    window.addEventListener("pagehide", clear);
    return () => { active = false; subscription.subscription.unsubscribe(); window.removeEventListener("pagehide", clear); session.dispose(); };
  }, [session]);
  const oversized = source.length > 2000;
  return <section data-no-lookup className="my-4 min-w-0 space-y-3 break-words rounded-card border border-border bg-card p-4 text-foreground" aria-label={label}>
    <h3 className="font-semibold">{label}</h3>
    <p className="text-xs text-muted-foreground">Detail dibuka atas permintaan. POS, kategori frasa, dan fungsi kalimat ditampilkan terpisah.</p>
    {oversized ? <p>Kalimat terlalu panjang. Pilih bagian yang lebih pendek, maksimum 2000 karakter.</p> : state.status === "error" && !state.retryable ? null : <button type="button" className={action} disabled={!state.actor || state.status === "loading" || !source.trim()} onClick={() => void session.request()}>{state.status === "loading" ? "Menganalisis…" : state.status === "error" ? "Coba analisis lagi" : "Lihat bentuk kata dan fungsi"}</button>}
    {!state.actor && <p className="text-xs text-muted-foreground">Masuk untuk meminta analisis detail.</p>}
    {state.status === "loading" && <p role="status">Menunggu analisis. Anda dapat menutup panel untuk membatalkan.</p>}
    {state.error && <p role="alert">{state.error}</p>}
    {state.analysis && <AnalysisPresentation key={JSON.stringify([source, language, selected])} analysis={state.analysis} selected={selected} caution={caution} />}
  </section>;
}
