import Link from "next/link";
import { activityText, agoId } from "@/lib/evidence-labels";

export interface ActivityRow {
  id: string | number;
  action_type: string | null;
  created_at: string | null;
}

/** Aktivitas terakhir (R7): maksimal 5, bahasa Indonesia, waktu relatif. "Lihat semua" menuju riwayat. */
export default function RecentActivity({ rows, now }: { rows: ActivityRow[]; now?: number }) {
  const shown = rows.slice(0, 5);
  return (
    <section aria-labelledby="aktivitas-terakhir" className="mt-10">
      <div className="flex items-end justify-between gap-3 mb-3">
        <h2 id="aktivitas-terakhir" className="font-serif text-2xl font-medium text-foreground">Aktivitas terakhir</h2>
        <Link href="/history" className="inline-flex items-center min-h-[44px] font-semibold text-brand-ink">Lihat semua</Link>
      </div>
      {shown.length === 0 ? (
        <p className="text-muted-foreground">Belum ada aktivitas. Simpan sebuah kata atau baca satu teks untuk memulai.</p>
      ) : (
        <ul className="border-t border-rule">
          {shown.map((r) => (
            <li key={r.id} className="border-b border-rule py-3 px-1 flex flex-wrap items-baseline gap-x-3">
              <span className="text-foreground">{activityText(r.action_type)}</span>
              <span className="text-sm text-muted-foreground">{agoId(r.created_at, now)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
