import Link from "next/link";
import { Flag } from "lucide-react";
import Kala from "@/components/illustrations/Kala";
import { LevelIcon, StageIcon } from "@/components/illustrations/Icons";
import { Badge, ButtonLink, Card, EmptyState } from "@/components/ui/primitives";
import PageTitle from "@/components/PageTitle";
import PetaRak, { type RakGroup } from "@/components/belajar/PetaRak";
import StatusMark from "@/components/belajar/StatusMark";
import MaterialSearchButton from "@/components/belajar/MaterialSearchButton";
import { LEVEL_NAMES, type LearningPath, type PathItem } from "@/lib/learning-path";


function ModuleRow({ item }: { item: PathItem }) {
  const isCurrent = item.state === "current";
  const unit = item.kind === "unit" ? "langkah" : "pelajaran";
  return (
    <li className={`border-b border-rule last:border-b-0 ${isCurrent ? "bg-brand-tint/50" : ""}`}>
      <Link href={item.href} className="flex items-center gap-3 min-h-[56px] py-2 px-3 hover:bg-muted/60 transition-colors">
        <StatusMark state={item.state} showLabel={false} />
        <span className="font-serif text-base text-muted-foreground w-10 shrink-0 nums" aria-label={`Kode modul ${item.code}`}>{item.code}</span>
        <span className="flex-1 min-w-0">
          <span className="block font-semibold text-foreground leading-snug">{item.title}</span>
          <span className="block text-xs text-muted-foreground nums">
            {item.empty ? "Segera hadir" : item.progress.total > 0 ? `${item.progress.done} dari ${item.progress.total} ${unit}` : ""}
          </span>
        </span>
        {(isCurrent || item.state === "done") && <StatusMark state={item.state} className="shrink-0 [&>svg]:hidden" />}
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

/** Daftar level dan tahap (tampilan lama, tetap tersedia lewat "Lihat sebagai daftar" untuk yang lebih suka membaca berurutan). */
function ListView({ path }: { path: LearningPath }) {
  return (
    <div>
      {path.levels.length > 0 && (
        <div className="space-y-3">
          {path.levels.map((lv, idx) => (
            <div key={lv.code}>
              <details open={lv.open} className="group rounded-card border border-border bg-card overflow-hidden">
                <summary className="flex items-center gap-3 min-h-[64px] px-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                  <LevelIcon level={lv.code} size={48} className="w-12 h-12" />
                  <span className="flex-1 min-w-0">
                    <span className="block font-serif text-xl font-medium leading-tight text-foreground">{lv.code} <span className="text-muted-foreground text-base font-normal">{LEVEL_NAMES[lv.code] ?? ""}</span></span>
                    {lv.range && <span className="block text-xs text-muted-foreground">Mengacu CEFR {lv.range}</span>}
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
                    <p className="font-semibold text-foreground">Gerbang: Tes Naik Level ke {g.target}</p>
                    <p className="text-sm text-muted-foreground">{g.note}</p>
                  </div>
                  <Link href={g.href} className="inline-flex items-center min-h-[44px] px-3 font-semibold text-brand-ink">Buka tes</Link>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {path.stages.length > 0 && (
        <section className="mt-10" aria-labelledby="tahap-modul">
          <h2 id="tahap-modul" className="font-serif text-2xl font-medium text-foreground">Tahap Modul Belajar</h2>
          <div className="mt-4 space-y-3">
            {path.stages.map((st) => (
              <details key={st.stage} open={st.open} className="group rounded-card border border-border bg-card overflow-hidden">
                <summary className="flex items-center gap-3 min-h-[64px] px-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                  <StageIcon stage={st.stage} size={48} className="w-12 h-12" />
                  <span className="flex-1 min-w-0">
                    <span className="block font-serif text-xl font-medium leading-tight text-foreground">{st.label}</span>
                    <span className="block text-xs text-muted-foreground line-clamp-1">{st.range ? `Mengacu CEFR ${st.range} · ` : ""}{st.blurb}</span>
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
    </div>
  );
}

/** Peta Belajar (K2-K3, D3): judul + garis ganda, rak buku dan panel jalur, pencarian materi. Murni presentasi. */
export default function LearningMapView({ path, previewOnly = false }: { path: LearningPath; previewOnly?: boolean }) {
  const { summary } = path;

  if (path.fallback) {
    return (
      <div className="mx-auto w-full max-w-[1040px] px-4 md:px-6 pt-6 lg:pt-16 pb-24 lg:pb-12">
        <div data-tour="peta">
          <PageTitle title="Peta Belajar" />
          <Card className="mt-6">
            <EmptyState
              icon={<Kala pose="berpikir" size={96} />}
              title="Peta belajar belum tersedia"
              description="Kursus Dasar dan Modul Belajar sedang disiapkan. Sementara itu, buka Ruang I untuk grammar, kosakata inti, dan bacaan berjenjang."
              action={<ButtonLink href="/ruang/belajar-dasar?semua=1" variant="secondary">Buka Ruang I</ButtonLink>}
            />
          </Card>
        </div>
      </div>
    );
  }

  const hasCurrent = (items: PathItem[]) => items.some((i) => i.state === "current");
  const course: RakGroup[] = path.levels.map((lv, idx) => ({
    key: lv.code,
    kind: "level",
    label: `${lv.code} ${LEVEL_NAMES[lv.code] ?? ""}`.trim(),
    range: lv.range,
    done: lv.done,
    total: lv.total,
    running: hasCurrent(lv.items),
    tone: lv.code.toLowerCase(),
    items: lv.items,
    nextLabel: path.levels[idx + 1]?.code ?? (path.gates.length ? "Tes Naik Level" : path.stages[0] ? `tahap ${path.stages[0].label}` : null),
    gate: idx === path.levels.length - 1 ? path.gates[0] ?? null : null,
  }));
  const study: RakGroup[] = path.stages.map((st, idx) => ({
    key: st.stage,
    kind: "stage",
    label: st.label,
    range: st.range,
    done: st.done,
    total: st.total,
    running: hasCurrent(st.items),
    tone: st.stage,
    items: st.items,
    nextLabel: path.stages[idx + 1] ? `tahap ${path.stages[idx + 1].label}` : null,
    gate: null,
  }));
  const initialKey = [...course, ...study].find((g) => g.running)?.key ?? course[0]?.key ?? study[0]?.key ?? "";
  const subtitle = summary.allDone
    ? "Semua modul selesai. Tidak ada yang terkunci, kamu boleh membuka ulang modul mana pun."
    : summary.indexOf && summary.indexOf.n > 0
      ? `Modul ${summary.indexOf.n} dari ${summary.indexOf.m} · tidak ada yang terkunci, kamu boleh membuka modul mana pun`
      : `${summary.indexOf?.m ?? 0} modul · tidak ada yang terkunci`;

  return (
    <div className="mx-auto w-full max-w-[1040px] px-4 md:px-6 pt-6 lg:pt-16 pb-24 lg:pb-12">
      <PageTitle title="Peta Belajar">{subtitle}</PageTitle>
      {previewOnly && <p className="-mt-3 mb-4"><Badge tone="muted">Pratinjau admin</Badge></p>}

      <div className="mb-6">
        <MaterialSearchButton />
      </div>

      <PetaRak course={course} study={study} initialKey={initialKey} allDone={summary.allDone}>
        <ListView path={path} />
      </PetaRak>

      <p className="mt-8 text-sm text-muted-foreground">
        Mengacu CEFR, bukan sertifikasi. Tidak ada yang dikunci. Mau melihat semua alat belajar? Buka{" "}
        <Link href="/ruang/belajar-dasar?semua=1" className="underline underline-offset-2 text-brand-ink font-semibold">Ruang I</Link>.
      </p>
    </div>
  );
}
