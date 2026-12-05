import { CheckCircle2, Circle, CircleDot } from "lucide-react";
import type { ModuleState } from "@/lib/learning-path";

const LABEL: Record<ModuleState, string> = { done: "Selesai", current: "Sekarang", todo: "Berikutnya" };

/**
 * Penanda status modul (S14): satu gaya di Peta Belajar dan Beranda. Ikon + kata biasa, tanpa kapital dan tanpa kapsul.
 * Status "Berikutnya" (belum dikerjakan) hanya berikon, supaya tidak ramai; teksnya tetap dibacakan pembaca layar.
 */
export default function StatusMark({ state, showLabel = true, className = "" }: { state: ModuleState; showLabel?: boolean; className?: string }) {
  const Icon = state === "done" ? CheckCircle2 : state === "current" ? CircleDot : Circle;
  const tone = state === "todo" ? "text-muted-foreground" : "text-brand-ink";
  const visible = showLabel && state !== "todo";
  return (
    <span className={`inline-flex items-center gap-1.5 ${tone} ${className}`}>
      <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
      {visible ? <span className="text-sm font-semibold">{LABEL[state]}</span> : <span className="sr-only">{LABEL[state]}</span>}
    </span>
  );
}
