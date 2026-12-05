import Link from "next/link";

export interface SummaryInput {
  saved: number;
  due: number;
  textsRead: number;
  modulesDone: number;
  reviewsWeek: number;
}

/** Ringkasan belajar (R6): lima angka berukuran sama. Sorotan hanya untuk "Perlu diulang sekarang" bila > 0. Tanpa kartu Idiom. */
export default function LearningSummary({ s }: { s: SummaryInput }) {
  const cells: { label: string; value: number; hot?: boolean }[] = [
    { label: "Kata tersimpan", value: s.saved },
    { label: "Perlu diulang sekarang", value: s.due, hot: s.due > 0 },
    { label: "Teks dibaca", value: s.textsRead },
    { label: "Modul selesai", value: s.modulesDone },
    { label: "Review 7 hari terakhir", value: s.reviewsWeek },
  ];
  return (
    <section aria-labelledby="ringkasan-belajar" className="mt-10">
      <h2 id="ringkasan-belajar" className="font-serif text-2xl font-medium text-foreground mb-3">Ringkasan belajar</h2>
      <dl className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {cells.map((c) => (
          <div key={c.label} className={`rounded-card border p-4 min-h-[104px] flex flex-col justify-between ${c.hot ? "border-2 border-foreground bg-warning-tint" : "border-border bg-card"}`}>
            <dd className="font-serif text-4xl font-medium text-foreground nums leading-none order-1">{c.value}</dd>
            <dt className="text-sm text-muted-foreground leading-snug order-2 mt-2">{c.label}</dt>
          </div>
        ))}
      </dl>
      {s.due > 0 && (
        <Link href="/review" className="inline-flex items-center min-h-[44px] mt-2 font-semibold text-brand-ink">Ulang {s.due} kata sekarang</Link>
      )}
    </section>
  );
}
