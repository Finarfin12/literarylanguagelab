"use client";

import { useState } from "react";
import { Flag } from "lucide-react";
import Link from "next/link";
import Bookshelf, { type ShelfGroup } from "@/components/learn/Bookshelf";
import FocusCard from "@/components/learn/FocusCard";
import LearningPath from "@/components/learn/LearningPath";
import { ButtonLink, ProgressBar } from "@/components/ui/primitives";
import type { PathGate, PathItem } from "@/lib/learning-path";

export interface RakGroup extends ShelfGroup {
  kind: "level" | "stage";
  items: PathItem[];
  /** Tujuan persen di panel: "A2", "tahap Transisi", "Tes Naik Level"; null bila tidak ada. */
  nextLabel: string | null;
  gate: PathGate | null;
}

/** Teks tombol panel: Lanjutkan modul sekarang; Mulai modul pertama yang belum selesai; Buka lagi bila semuanya selesai. */
export function panelAction(items: PathItem[]): { label: string; href: string } | null {
  if (items.length === 0) return null;
  const cur = items.find((i) => i.state === "current");
  if (cur) return { label: `Lanjutkan ${cur.code}`, href: cur.continueHref };
  const open = items.find((i) => i.state !== "done" && !i.empty);
  if (open) return { label: `Mulai ${open.code}`, href: open.continueHref };
  return { label: `Buka lagi ${items[0].code}`, href: items[0].href };
}

/**
 * Rak buku dan panel jalur (D3): satu punggung per level/tahap; ketuk (Tab + Enter/Spasi) membuka panel level itu.
 * HP: rak di atas, panel di bawah; desktop: rak di kiri, panel di kanan. "Lihat sebagai daftar" memunculkan daftar lama
 * (children) untuk yang lebih suka membaca berurutan.
 */
export default function PetaRak({ course, study, initialKey, allDone, children }: { course: RakGroup[]; study: RakGroup[]; initialKey: string; allDone: boolean; children: React.ReactNode }) {
  const [selected, setSelected] = useState(initialKey);
  const [asList, setAsList] = useState(false);
  const all = [...course, ...study];
  const group = all.find((g) => g.key === selected) ?? all[0];
  const action = group ? panelAction(group.items) : null;
  const curIdx = group ? group.items.findIndex((i) => i.state === "current") : -1;
  const percent = group && group.total ? Math.round((group.done / group.total) * 100) : 0;
  const kala = allDone ? "merayakan" : "membaca";

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-4">
        <p className="text-sm text-muted-foreground">{asList ? "Daftar semua level dan tahap." : "Ketuk buku untuk membuka jalurnya."}</p>
        <button type="button" onClick={() => setAsList((v) => !v)} aria-pressed={asList} className="min-h-[44px] px-2 text-sm font-semibold text-brand-ink underline underline-offset-2">
          {asList ? "Lihat sebagai rak" : "Lihat sebagai daftar"}
        </button>
      </div>

      {asList ? (
        children
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] gap-8 lg:gap-10 items-start" data-tour="peta">
          <div className="space-y-8 min-w-0">
            <Bookshelf title="Kursus dasar" groups={course} selected={selected} onSelect={setSelected} controls="panel-rak" kalaPose={kala} />
            <Bookshelf title="Modul belajar" groups={study} selected={selected} onSelect={setSelected} controls="panel-rak" />
          </div>

          {group && (
            <FocusCard id="panel-rak" role="region" aria-live="polite" aria-labelledby="panel-rak-judul" className="min-w-0">
              <div className="flex items-baseline justify-between gap-3">
                <h2 id="panel-rak-judul" className="font-serif text-[28px] font-medium leading-tight text-foreground">{group.label}</h2>
                <span className="text-sm text-muted-foreground nums shrink-0">{percent}%{group.nextLabel ? ` menuju ${group.nextLabel}` : ""}</span>
              </div>
              {group.range && <p className="text-sm text-muted-foreground mt-1">Mengacu CEFR {group.range}</p>}
              <ProgressBar value={percent} label={`Kemajuan ${group.label}`} className="mt-3 mb-3" />
              <LearningPath points={group.items} currentIndex={curIdx} localNumbers={group.items.map((_, i) => i + 1)} showKala={false} rowHeight={84} />
              {group.gate && (
                <div className="mt-2 mb-4 flex items-start gap-3 rounded-control border border-dashed border-border p-3">
                  <Flag className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-foreground">Gerbang: Tes Naik Level ke {group.gate.target}</p>
                    <p className="text-sm text-muted-foreground">{group.gate.note}</p>
                    <Link href={group.gate.href} className="inline-flex items-center min-h-[44px] font-semibold text-brand-ink">Buka tes</Link>
                  </div>
                </div>
              )}
              {action && (
                <ButtonLink href={action.href} className="w-full sm:w-auto min-h-[48px] px-6" tour="lanjutkan">
                  {action.label}
                </ButtonLink>
              )}
            </FocusCard>
          )}
        </div>
      )}
    </div>
  );
}
