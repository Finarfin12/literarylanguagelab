import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle, CircleDot, Flag } from "lucide-react";
import Kala from "@/components/illustrations/Kala";
import { LevelIcon, StageIcon } from "@/components/illustrations/Icons";
import { Badge, ButtonLink, Card, EmptyState, Eyebrow, ProgressBar } from "@/components/ui/primitives";
import MaterialSearchButton from "@/components/belajar/MaterialSearchButton";
import type { LearningPath, PathItem } from "@/lib/learning-path";

const LEVEL_NAMES: Record<string, string> = { A0: "Pra-pemula", A1: "Pemula", A2: "Dasar", B1: "Menengah", B2: "Menengah atas", C1: "Mahir" };

function StateIcon({ item }: { item: PathItem }) {
  if (item.state === "done") return <CheckCircle2 className="w-5 h-5 text-brand-ink shrink-0" aria-hidden="true" />;
  if (item.state === "current") return <CircleDot className="w-5 h-5 text-brand-ink shrink-0" aria-hidden="true" />;
  return <Circle className="w-5 h-5 text-muted-foreground shrink-0" aria-hidden="true" />;
}

function stateText(item: PathItem): string {
  return item.state === "done" ? "Selesai" : item.state === "current" ? "Sekarang" : "Berikutnya";
}

function ModuleRow({ item }: { item: PathItem }) {
  const isCurrent = item.state === "current";
  const unit = item.kind === "unit" ? "langkah" : "pelajaran";
  return (
    <li className={`border-b border-rule last:border-b-0 ${isCurrent ? "bg-brand-tint/50" : ""}`}>
      <Link href={item.href} className="flex items-center gap-3 min-h-[56px] py-2 px-3 hover:bg-muted/60 transition-colors">
        <StateIcon item={item} />
        <span className="font-serif text-base text-muted-foreground w-10 shrink-0 nums" aria-label={`Kode modul ${item.code}`}>{item.code}</span>
        <span className="flex-1 min-w-0">
          <span className="block font-semibold text-foreground leading-snug">{item.title}</span>
          <span className="block text-xs text-muted-foreground nums">
            <span className="sr-only">{stateText(item)}. </span>
            {item.empty ? "Segera hadir" : item.progress.total > 0 ? `${item.progress.done} dari ${item.progress.total} ${unit}` : ""}
          </span>
        </span>
        {isCurrent && <Badge>Sekarang</Badge>}
        {item.state === "done" && <span className="text-xs font-semibold text-brand-ink hidden sm:inline">Selesai</span>}
      </Link>
      {item.support.length > 0 && (
        <p className="px-3 pb-2 pl-[4.75rem] text-xs text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-semibold">Latihan pendukung:</span>
          {item.support.map((s) => (
            <Link key={s.href} href={s.href} className="inline-flex items-center min-h-[32px] underline underline-offset-2 text-brand-ink">{s.label}</Link>
          ))}
        </p>
      )}
    </li>
  );
}

/** Peta Belajar (K2-K3): ringkasan + Lanjutkan, pencarian materi, level A0-A2, gerbang tes, lalu tahap Modul. Murni presentasi. */
export default function LearningMapView({ path, previewOnly = false }: { path: LearningPath; previewOnly?: boolean }) {
  const { summary } = path;

  if (path.fallback) {
    return (
      <div className="mx-auto w-full max-w-[960px] px-4 md:px-6 pt-6 pb-24 lg:pb-12">
        <div data-tour="peta">
          <Eyebrow>Peta Belajar</Eyebrow>
          <h1 className="font-serif text-[28px] md:text-4xl font-medium leading-[1.15] text-foreground mt-1">Peta Belajar</h1>
          <Card className="mt-6">
            <EmptyState
              icon={<Kala pose="tidur" size={96} />}
              title="Peta belajar belum tersedia"
              description="Kursus Dasar dan Modul Belajar sedang disiapkan. Sementara itu, buka Ruang I untuk grammar, kosakata inti, dan bacaan berjenjang."
              action={<ButtonLink href="/ruang/belajar-dasar?semua=1" variant="secondary">Buka Ruang I</ButtonLink>}
            />
          </Card>
        </div>
      </div>
    );
  }

  const cur = summary.current;
  const mascot = summary.allDone ? "merayakan" : cur?.started ? "membaca" : "menyapa";

  return (
    <div className="mx-auto w-full max-w-[960px] px-4 md:px-6 pt-6 pb-24 lg:pb-12">
      <header className="mb-6 flex items-center gap-2 flex-wrap">
        <Eyebrow>Peta Belajar</Eyebrow>
        {previewOnly && <Badge tone="muted">Pratinjau admin</Badge>}
      </header>

      {/* Ringkasan: posisi, persen, Selesai · Sekarang · Berikutnya, Lanjutkan */}
      <Card className="border-brand-solid/40 bg-brand-tint/40" data-tour="peta">
        <div className="flex items-start gap-4">
          <Kala pose={mascot} size={88} className="hidden sm:inline-block" />
          <div className="min-w-0 flex-1">
            <h1 className="font-serif text-[26px] md:text-[34px] font-medium leading-[1.15] text-foreground">
              {summary.allDone ? "Semua modul selesai" : summary.indexOf && summary.indexOf.n > 0 ? `Modul ${summary.indexOf.n} dari ${summary.indexOf.m}` : `${summary.indexOf?.m ?? 0} modul`}
            </h1>
            {summary.groupLabel && (
              <p className="text-sm md:text-base text-muted-foreground mt-1 nums">
                {summary.groupLabel} · {summary.percentToNext}% {summary.nextLabel ? `menuju ${summary.nextLabel}` : "selesai"}
              </p>
            )}
            {summary.groupLabel && <ProgressBar value={summary.percentToNext} label={`Kemajuan ${summary.groupLabel}`} className="mt-3 max-w-md" />}
          </div>
        </div>

        <ol className="mt-5 space-y-2 text-sm" aria-label="Selesai, sekarang, berikutnya">
          {summary.done && (
            <li className="flex items-center gap-2 text-muted-foreground">
              <CheckCircle2 className="w-4 h-4 text-brand-ink shrink-0" aria-hidden="true" />
              <span><span className="font-semibold">Selesai:</span> {summary.done.title}</span>
            </li>
          )}
          {cur && (
            <li className="flex items-center gap-2 text-foreground">
              <CircleDot className="w-4 h-4 text-brand-ink shrink-0" aria-hidden="true" />
              <span><span className="font-semibold">Sekarang:</span> {cur.title}</span>
            </li>
          )}
          {summary.next && (
            <li className="flex items-center gap-2 text-muted-foreground">
              <Circle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span><span className="font-semibold">Berikutnya:</span> {summary.next.title}</span>
            </li>
          )}
        </ol>

        {cur && (
          <div className="mt-5">
            <ButtonLink href={cur.continueHref} className="w-full sm:w-auto" tour="lanjutkan">
              {cur.started ? "Lanjutkan" : "Mulai"} <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </ButtonLink>
          </div>
        )}
      </Card>

      <div className="mt-4">
        <MaterialSearchButton />
      </div>

      {/* Level A0-A2 dari Kursus Dasar */}
      {path.levels.length > 0 && (
        <div className="mt-8 space-y-3">
          {path.levels.map((lv, idx) => (
            <div key={lv.code}>
              <details open={lv.open} className="group rounded-card border border-border bg-card overflow-hidden">
                <summary className="flex items-center gap-3 min-h-[64px] px-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                  <LevelIcon level={lv.code} size={44} />
                  <span className="flex-1 min-w-0">
                    <span className="block font-serif text-xl font-medium leading-tight text-foreground">{lv.code} <span className="text-muted-foreground text-base font-normal">{LEVEL_NAMES[lv.code] ?? ""}</span></span>
                  </span>
                  <span className="text-sm font-semibold text-muted-foreground nums">{lv.done}/{lv.total}</span>
                </summary>
                <ul className="border-t border-rule">
                  {lv.items.map((item) => <ModuleRow key={item.code} item={item} />)}
                </ul>
              </details>
              {idx === path.levels.length - 1 && path.gates.map((g) => (
                <div key={g.after} className={`mt-3 flex items-center gap-3 rounded-card border border-dashed p-4 ${g.ready ? "border-brand-solid bg-brand-tint/40" : "border-border"}`}>
                  <Flag className="w-5 h-5 text-muted-foreground shrink-0" aria-hidden="true" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-foreground">Gerbang: Tes Naik Level → {g.target}</p>
                    <p className="text-sm text-muted-foreground">{g.note}</p>
                  </div>
                  <Link href={g.href} className="inline-flex items-center min-h-[44px] px-3 font-semibold text-brand-ink">Buka tes</Link>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Tahap Modul Belajar */}
      {path.stages.length > 0 && (
        <section className="mt-10" aria-labelledby="tahap-modul">
          <Eyebrow>Modul Belajar</Eyebrow>
          <h2 id="tahap-modul" className="font-serif text-2xl font-medium text-foreground mt-1">Tahap Modul Belajar</h2>
          <p className="text-sm text-muted-foreground mt-1">Pelajaran lengkap per mata pelajaran. Nama tahap saja, tanpa klaim level.</p>
          <div className="mt-4 space-y-3">
            {path.stages.map((st) => (
              <details key={st.stage} open={st.open} className="group rounded-card border border-border bg-card overflow-hidden">
                <summary className="flex items-center gap-3 min-h-[64px] px-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                  <StageIcon stage={st.stage} size={44} />
                  <span className="flex-1 min-w-0">
                    <span className="block font-serif text-xl font-medium leading-tight text-foreground">{st.label}</span>
                    <span className="block text-xs text-muted-foreground line-clamp-1">{st.blurb}</span>
                  </span>
                  <span className="text-sm font-semibold text-muted-foreground nums">{st.done}/{st.total}</span>
                </summary>
                <ul className="border-t border-rule">
                  {st.items.map((item) => <ModuleRow key={item.code} item={item} />)}
                </ul>
              </details>
            ))}
          </div>
        </section>
      )}

      <p className="mt-8 text-sm text-muted-foreground">
        Tidak ada yang dikunci: kamu boleh membuka modul mana pun. Mau melihat semua alat belajar? Buka{" "}
        <Link href="/ruang/belajar-dasar?semua=1" className="underline underline-offset-2 text-brand-ink font-semibold">Ruang I</Link>.
      </p>
    </div>
  );
}
