"use client";
import { REVIEWED_EXAMPLES } from "@/lib/morphosyntax/reviewed";
import { MODULE_MORPHOSYNTAX } from "@/lib/morphosyntax/module-links";
import { AnalysisPresentation } from "./MorphosyntaxPanel";

export default function ReviewedLessonExamples({ slug, anchor, onPractice }: { slug: string; anchor?: string; onPractice: () => void }) {
  const link = MODULE_MORPHOSYNTAX[slug];
  if (!link || (anchor && anchor !== link.anchor)) return null;
  return <aside aria-label="Contoh bentuk kata dan struktur" className="my-5 min-w-0 space-y-4 rounded-card border border-border bg-card p-4">
    <h3 className="font-semibold">Hubungkan bentuk, fungsi, dan struktur</h3><p className="text-sm text-muted-foreground">{link.reason}</p>
    {link.examples.map(id => { const example = REVIEWED_EXAMPLES.find(item => item.id === id)!; return <details key={id} className="rounded-control border border-border p-3"><summary className="min-h-11 cursor-pointer py-2 font-medium focus-visible:outline-2 focus-visible:outline-brand">{example.title} · {example.analysis.language === "id" ? "Bahasa Indonesia" : "English"}</summary><p className="my-3 whitespace-pre-wrap font-serif">{example.analysis.source}</p><p className="my-3 text-sm">Amati: {example.observation}</p><AnalysisPresentation analysis={example.analysis} /></details>; })}
    <p className="text-sm">Contoh ini untuk pengamatan, tanpa nilai atau pencatatan baru. Terapkan cara membaca bentuk dan fungsi pada aktivitas pelajaran yang sudah tersedia.</p><button type="button" className="min-h-11 rounded-control border border-border px-3 py-2 focus-visible:outline-2 focus-visible:outline-brand" onClick={onPractice}>Ke aktivitas pelajaran</button>
  </aside>;
}
