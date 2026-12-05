import { CEFR_NOT_CERTIFICATION, cefrBadgeText, cefrRelatedText, descriptorPdfUrl, descriptorSourceText, reviewedAtText, type CefrInfo } from "@/lib/cefr-data";

/** Lencana CEFR (C5a, C5b): "Mengacu CEFR B1", "Disarankan mulai dari level B2", atau catatan tidak berlaku. */
export function CefrBadge({ info, scope = "lesson" }: { info: CefrInfo; scope?: "lesson" | "unit" }) {
  const tone = info.kind === "capaian" ? "bg-brand-tint text-brand-ink border-brand-ink/40" : "bg-muted text-foreground border-foreground/30";
  return <span className={`inline-flex items-center rounded-full border px-3 py-1 text-sm font-semibold ${tone}`}>{cefrBadgeText(info, scope)}</span>;
}

/**
 * Blok CEFR di bawah judul pelajaran atau unit: lencana, teks_ui, baris "Terkait" (prasyarat), dan rincian lipat "Deskriptor CEFR".
 * Hanya informasi: tidak ada tombol yang mengunci apa pun. Item yang perlu ditinjau tampil sama (status internal, C8).
 */
export default function CefrBlock({ info, scope = "lesson" }: { info: CefrInfo | null | undefined; scope?: "lesson" | "unit" }) {
  if (!info) return null;
  const related = cefrRelatedText(info);
  const showDetail = info.kind === "capaian" && info.descriptors.length > 0;
  return (
    <section aria-label="Kaitan CEFR" className="my-5">
      <div className="flex flex-wrap items-center gap-2">
        <CefrBadge info={info} scope={scope} />
        {info.kind !== "tidak_berlaku" && <span className="text-xs text-muted-foreground">{CEFR_NOT_CERTIFICATION}</span>}
      </div>
      {info.ui && info.kind === "capaian" && <p className="mt-2 text-foreground">{info.ui}</p>}
      {related && <p className="mt-2 text-sm text-muted-foreground">{related}</p>}
      {showDetail && (
        <details className="mt-2 group rounded-control border border-border bg-card">
          <summary className="min-h-[44px] flex items-center px-3 cursor-pointer text-sm font-semibold text-brand-ink list-none [&::-webkit-details-marker]:hidden">
            Deskriptor CEFR · {info.descriptors.length}
          </summary>
          <ul className="px-3 pb-3 space-y-3">
            {info.descriptors.map((d) => (
              <li key={d.id} className="text-sm">
                <p className="font-semibold text-foreground">
                  {d.skala} · {d.level}
                  {d.sublevel ? ` · ${d.sublevel}` : ""}
                </p>
                <p className="text-muted-foreground">{d.ringkasan}</p>
                <a href={descriptorPdfUrl(d)} target="_blank" rel="noopener noreferrer" className="text-brand-ink underline underline-offset-2">
                  {descriptorSourceText(d)}
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

/** "Terakhir diperiksa: 4 Desember 2026 · Tim LLL" (C6). Tidak tampil bila tanggal kosong. */
export function ReviewedAt({ iso }: { iso: string | null | undefined }) {
  const text = reviewedAtText(iso);
  if (!text) return null;
  return <p className="mt-6 text-sm text-muted-foreground">{text}</p>;
}
