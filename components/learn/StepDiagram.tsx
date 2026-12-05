"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import LessonMarkdown from "@/components/study/LessonMarkdown";

/**
 * Diagram bertahap (K21): ◀ 1/N ▶. Tiap langkah berupa Markdown. Pergantian langkah memakai animasi halus
 * (kelas lll-step-in) yang mati bila pengguna memilih prefers-reduced-motion. Papan tombol ≥ 44px.
 */
export default function StepDiagram({ steps }: { steps: string[] }) {
  const [i, setI] = useState(0);
  const total = steps.length;
  const go = (n: number) => setI(Math.max(0, Math.min(total - 1, n)));
  const btn =
    "inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-control border border-border bg-card text-foreground hover:bg-muted disabled:opacity-40 disabled:hover:bg-card";

  return (
    <section aria-label={`Diagram bertahap, ${total} langkah`} className="my-6 rounded-card border border-border bg-card p-4 md:p-5">
      <div key={i} className="lll-step-in min-h-[96px]" aria-live="polite">
        <LessonMarkdown>{steps[i]}</LessonMarkdown>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button type="button" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Langkah sebelumnya" className={btn}>
          <ChevronLeft className="w-5 h-5" aria-hidden="true" />
        </button>
        <p className="flex-1 text-center text-sm font-semibold text-muted-foreground nums" aria-label={`Langkah ${i + 1} dari ${total}`}>
          {i + 1} / {total}
        </p>
        <div className="hidden sm:flex items-center gap-1.5" aria-hidden="true">
          {steps.map((_, n) => (
            <span key={n} className={`h-2 rounded-full transition-all ${n === i ? "w-6 bg-brand-solid" : "w-2 bg-border"}`} />
          ))}
        </div>
        <button type="button" onClick={() => go(i + 1)} disabled={i === total - 1} aria-label="Langkah berikutnya" className={btn}>
          <ChevronRight className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
