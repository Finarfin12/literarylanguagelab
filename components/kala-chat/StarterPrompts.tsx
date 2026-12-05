import { KALA_STARTERS } from "@/lib/kala-chat";
export default function StarterPrompts({ choose }: { choose: (s: string) => void }) {
  return <div className="grid sm:grid-cols-2 gap-3 mt-5">{KALA_STARTERS.map(s => <button key={s} onClick={() => choose(s)} className="min-h-14 rounded-control border border-border bg-card p-4 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-brand">{s}</button>)}</div>;
}
