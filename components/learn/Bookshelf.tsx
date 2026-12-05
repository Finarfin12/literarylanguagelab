"use client";

import Kala from "@/components/illustrations/Kala";

export interface ShelfGroup {
  key: string;
  /** Teks di punggung: "A1 Pemula" atau "Fondasi". */
  label: string;
  /** Rentang CEFR ("A2–B1"); null bila belum dipetakan. */
  range: string | null;
  done: number;
  total: number;
  /** Level/tahap yang sedang dikerjakan: berbingkai kuning (D3). */
  running: boolean;
  /** Nama token warna punggung: "a1", "fondasi", ... (--spine-<tone>). */
  tone: string;
}

/** Tinggi punggung bervariasi menurut jumlah modul (data), bukan acak: 150 px + 8 px per modul, maksimal 10 modul. */
export function spineHeight(total: number): number {
  return 150 + Math.min(Math.max(total, 0), 10) * 8;
}

function Spine({ group, selected, onSelect, controls }: { group: ShelfGroup; selected: boolean; onSelect: () => void; controls: string }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-controls={controls}
      aria-label={`${group.label}, ${group.done} dari ${group.total} modul selesai${group.range ? `, mengacu CEFR ${group.range}` : ""}${group.running ? ", sedang kamu kerjakan" : ""}`}
      data-running={group.running ? "" : undefined}
      className="book-spine relative shrink-0 w-14 flex flex-col items-center justify-between py-2 rounded-t-[6px] rounded-b-[2px] text-white transition-transform"
      style={{
        height: spineHeight(group.total),
        background: `var(--spine-${group.tone})`,
        border: `${selected ? 3 : 1}px solid var(--ink-line)`,
        transform: selected ? "translateY(-6px)" : undefined,
        outline: group.running ? "3px solid var(--now)" : undefined,
        outlineOffset: 2,
        boxShadow: group.running ? "0 0 0 5px var(--ink-line)" : undefined,
      }}
    >
      <span className="rounded px-1.5 py-0.5 text-xs font-bold nums" style={{ background: "rgba(0,0,0,0.35)" }} aria-hidden="true">
        {group.done}/{group.total}
      </span>
      <span className="font-serif text-[15px] leading-none whitespace-nowrap" style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }} aria-hidden="true">
        {group.label}
      </span>
      <span className="block w-9 h-1 rounded-full" style={{ background: "rgba(255,255,255,0.55)" }} aria-hidden="true" />
    </button>
  );
}

/** Satu rak: judul serif, deretan punggung buku di atas papan kayu, Kala (boleh tidak ada) duduk di ujung papan. */
export default function Bookshelf({
  title,
  groups,
  selected,
  onSelect,
  controls,
  kalaPose,
}: {
  title: string;
  groups: ShelfGroup[];
  selected: string;
  onSelect: (key: string) => void;
  controls: string;
  kalaPose?: "membaca" | "merayakan";
}) {
  if (groups.length === 0) return null;
  return (
    <section aria-label={title} className="min-w-0">
      <h2 className="font-serif text-xl font-medium text-foreground mb-3">{title}</h2>
      <div className="flex items-end gap-2 px-2 pt-3 overflow-x-auto" style={{ minHeight: spineHeight(Math.max(...groups.map((g) => g.total))) + 28 }}>
        {groups.map((g) => (
          <Spine key={g.key} group={g} selected={g.key === selected} onSelect={() => onSelect(g.key)} controls={controls} />
        ))}
        {kalaPose && (
          <span className="ml-auto pl-2 shrink-0 hidden sm:block" aria-hidden="true">
            <Kala pose={kalaPose} size={96} />
          </span>
        )}
      </div>
      <div className="h-3 rounded-sm" style={{ background: "var(--shelf, #8c6a45)", boxShadow: "0 2px 0 var(--ink-line)" }} aria-hidden="true" />
    </section>
  );
}
