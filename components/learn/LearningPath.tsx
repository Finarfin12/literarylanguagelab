import Link from "next/link";
import { Check } from "lucide-react";
import Kala from "@/components/illustrations/Kala";
import type { PathItem } from "@/lib/learning-path";

const DEFAULT_ROW_H = 112;

/**
 * Jalur berliku (D2, D3): beberapa titik modul yang dihubungkan jalan melengkung. Selesai = titik hijau bergaris putus-putus,
 * sekarang = titik kuning besar ("kamu di sini", berdenyut dua kali), berikutnya = titik putih.
 * Strukturnya <ol> sungguhan: tiap judul modul adalah tautan, modul sekarang bertanda aria-current="step", dan
 * urutan tab mengikuti urutan modul. Gambar jalan dan Kala hanya hiasan (aria-hidden).
 */
export default function LearningPath({ points, currentIndex, localNumbers, showKala = true, rowHeight = DEFAULT_ROW_H }: { points: PathItem[]; currentIndex: number; localNumbers?: number[]; showKala?: boolean; rowHeight?: number }) {
  const ROW_H = rowHeight;
  const n = points.length;
  if (n === 0) return null;
  const H = n * ROW_H;
  const xs = points.map((_, i) => (i % 2 === 0 ? 9 : 91));
  const ys = points.map((_, i) => i * ROW_H + ROW_H / 2);
  const seg = (i: number) => {
    const my = (ys[i] + ys[i + 1]) / 2;
    return `M${xs[i]} ${ys[i]} C${xs[i]} ${my}, ${xs[i + 1]} ${my}, ${xs[i + 1]} ${ys[i + 1]}`;
  };
  return (
    <div className="relative" style={{ height: H }}>
      <svg viewBox={`0 0 100 ${H}`} preserveAspectRatio="none" className="absolute inset-0 w-full h-full" aria-hidden="true" focusable="false">
        {points.slice(0, -1).map((p, i) => (
          <g key={p.code}>
            <path d={seg(i)} fill="none" stroke="var(--rule)" strokeWidth="18" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity="0.9" />
            {p.state === "done" && (
              <path d={seg(i)} fill="none" stroke="var(--brand)" strokeWidth="5" strokeLinecap="round" strokeDasharray="0.1 11" vectorEffect="non-scaling-stroke" />
            )}
          </g>
        ))}
      </svg>
      {showKala && currentIndex >= 0 && currentIndex < n && (
        <span className="absolute" style={{ [currentIndex % 2 === 0 ? "right" : "left"]: "6%", top: ys[currentIndex] - 20 }} aria-hidden="true">
          <Kala pose="membaca" size={64} />
        </span>
      )}
      <ol className="absolute inset-0 list-none m-0 p-0">
        {points.map((p, i) => {
          const left = i % 2 === 0;
          const current = i === currentIndex && p.state === "current";
          const size = current ? 52 : 40;
          return (
            <li key={p.code} className="absolute inset-x-0" style={{ top: ys[i] - size / 2, height: size }}>
              <Link
                href={p.href}
                aria-current={current ? "step" : undefined}
                className={`absolute flex items-center gap-3 min-h-[44px] ${left ? "left-0 pr-2" : "right-0 flex-row-reverse text-right pl-2"} max-w-[78%]`}
                style={{ top: (size - 44) / 2 }}
              >
                <span
                  className={`shrink-0 flex items-center justify-center rounded-full border-2 font-bold text-sm nums ${current ? "now-dot w-[52px] h-[52px] text-base" : "w-10 h-10"} ${
                    p.state === "done" ? "bg-brand-solid border-foreground text-on-brand" : current ? "border-foreground" : "bg-card border-foreground text-foreground"
                  }`}
                  style={current ? { background: "var(--now)", color: "var(--on-now)" } : undefined}
                >
                  {p.state === "done" ? <Check className="w-5 h-5" aria-hidden="true" /> : (localNumbers?.[i] ?? i + 1)}
                  <span className="sr-only">{p.state === "done" ? "Selesai" : current ? "Sekarang" : "Berikutnya"}: </span>
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold text-foreground leading-snug">{p.title}</span>
                  {current && <span className="block text-xs font-semibold text-warning-ink">kamu di sini</span>}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
