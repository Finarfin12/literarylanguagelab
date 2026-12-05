// Peta Belajar (K2, K2a-K2c, K3): satu peta dari Kursus Dasar (A0-A2) dan Modul Belajar (tahap Fondasi-Lanjut).
// Fungsi murni, tanpa akses database, diuji di tests/learning-path.test.mts. Penomoran ("A1.3", "F.2") dan
// "Modul N dari M" dihitung dari data, bukan angka tetap. Tidak ada yang dikunci: statusnya hanya done/current/todo.
import { COURSE_LEVELS } from "./course.ts";
import { STAGES, STAGE_BLURBS, STAGE_LABELS, lessonsOf, orderSubjects, type Stage } from "./study.ts";

export type ModuleState = "done" | "current" | "todo";

export interface PathUnit {
  slug: string;
  title: string;
  cefr_level: string;
  sort_order: number;
  /** Jumlah langkah yang sudah berisi; 0 = belum ada isi (tidak dipilih sebagai "Sekarang"). */
  ready_steps?: number;
  /** Level CEFR yang dirujuk unit ("A1"; bunyi-huruf: jalur mulai dari nol, rujukannya A1). Kosong bila belum dipetakan. */
  cefr_ref?: string | null;
  steps?: { type: string; title?: string; topic_slug?: string }[];
}

export interface PathUnitProgress {
  unit_slug: string;
  step_index: number;
  completed_at: string | null;
}

export interface PathSubject {
  slug: string;
  stage: string;
  title: string;
  sort_order: number;
}

export interface PathLesson {
  slug: string;
  subject_slug: string;
  sort_order: number;
  title?: string;
  tool_paths?: string[];
  /** Level CEFR hasil pemetaan ("B1", boleh rentang "B1-B2"); null untuk pelajaran tidak_berlaku. */
  cefr_level?: string | null;
}

export interface PathInput {
  units: readonly PathUnit[];
  unitProgress: readonly PathUnitProgress[];
  subjects: readonly PathSubject[];
  lessons: readonly PathLesson[];
  completedLessons: ReadonlySet<string>;
  /** Level CEFR profil; null = belum ditentukan (dianggap pemula). */
  cefr: string | null;
  /** Level berikutnya bila syarat naik level terpenuhi dan tes boleh diambil (loadLevelUpTarget); selain itu null. */
  levelUpTarget?: string | null;
  /** Flag `kursus_dasar` (atau admin). */
  courseVisible: boolean;
  /** Flag `modul_belajar` (atau admin). */
  studyVisible: boolean;
  /** Nama tampilan untuk path latihan pendukung; bawaan: SUPPORT_LABELS lalu path yang dirapikan. */
  labelOf?: (path: string) => string;
}

export interface SupportLink {
  label: string;
  href: string;
}

export interface PathItem {
  /** Kode unik: "A1.3" (unit kursus) atau "F.2" (mata pelajaran tahap). */
  code: string;
  kind: "unit" | "subject";
  slug: string;
  title: string;
  /** Tujuan saat judul diklik. */
  href: string;
  /** Tujuan tombol Lanjutkan: unit = pemutar; mata pelajaran = pelajaran pertama yang belum selesai. */
  continueHref: string;
  state: ModuleState;
  started: boolean;
  /** Belum ada isi: tampil "Segera" dan tidak dipilih sebagai langkah sekarang. */
  empty: boolean;
  progress: { done: number; total: number };
  /** Urutan 1-based di seluruh peta ("Modul N"). */
  n: number;
  /** Latihan pendukung (K3). */
  support: SupportLink[];
}

export interface PathLevel {
  /** "A0", "A1", "A2", ... */
  code: string;
  items: PathItem[];
  done: number;
  total: number;
  /** Terbuka otomatis: level yang sedang dikerjakan. */
  open: boolean;
  /** Rentang level CEFR yang dirujuk unitnya ("A1" atau "A1-A2"); null bila belum dipetakan. */
  range: string | null;
}

export interface PathStageGroup {
  stage: Stage;
  label: string;
  blurb: string;
  items: PathItem[];
  done: number;
  total: number;
  open: boolean;
  /** Rentang level CEFR pelajaran di tahap ini (capaian dan prasyarat): "B1-C1"; null bila belum dipetakan. */
  range: string | null;
}

export interface PathGate {
  /** Level yang mendahului gerbang, mis. "A2". */
  after: string;
  target: string;
  /** Semua modul level itu selesai dan tes naik level boleh diambil. Hanya info: tidak mengunci. */
  ready: boolean;
  href: string;
  note: string;
}

export interface PathSummary {
  /** Kode grup yang sedang dikerjakan: "A1" atau "fondasi"; null bila tidak ada. */
  groupCode: string | null;
  groupKind: "level" | "stage" | null;
  /** Teks tampilan: "Level A1" atau "Tahap Fondasi" (tanpa label CEFR untuk tahap, Q5). */
  groupLabel: string | null;
  /** Modul selesai ÷ modul di grup itu, 0-100. */
  percentToNext: number;
  /** Tujuan persen: "A2", "tahap Transisi", atau "Tes Naik Level"; null bila tidak ada. */
  nextLabel: string | null;
  /** Modul yang paling akhir diselesaikan sebelum "Sekarang". */
  done: PathItem | null;
  current: PathItem | null;
  next: PathItem | null;
  /** "Modul N dari M" lintas seluruh peta. */
  indexOf: { n: number; m: number } | null;
  /** Semua modul yang punya isi sudah selesai. */
  allDone: boolean;
}

export interface LearningPath {
  summary: PathSummary;
  levels: PathLevel[];
  gates: PathGate[];
  stages: PathStageGroup[];
  /** Tidak ada data yang bisa ditampilkan (flag mati atau tabel belum ada): halaman memakai tampilan cadangan. */
  fallback: boolean;
}

/** Nama tampilan path latihan pendukung yang umum; selain itu path dirapikan. */
export const SUPPORT_LABELS: Record<string, string> = {
  "/pasangan-bunyi": "Pasangan Bunyi",
  "/kesalahan-umum": "Kesalahan Umum",
  "/frasa-harian": "Frasa harian",
  "/vocabulary/core": "Kosakata Inti",
  "/idioms": "Idiom",
  "/latihan-membaca": "Latihan Skimming & Scanning",
  "/english-lab/grammar": "Grammar Dasar",
  "/kata/grammar": "Grammar",
  "/english-lab/grammar-clinic": "Grammar Clinic",
  "/english-lab/dialogue-simulator": "Dialogue Simulator",
  "/english-lab/listening-test": "Listening Test",
  "/tools/pronunciation-clinic": "Pronunciation Clinic",
  "/tools/writing-assistant": "AI Writing Assistant",
};

const MAX_SUPPORT = 4;

function prettyPath(path: string): string {
  const last = path.split("/").filter(Boolean).pop() ?? path;
  const words = last.replace(/[-_]+/g, " ").trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : path;
}

const levelRank = (l: string): number => {
  const i = (COURSE_LEVELS as readonly string[]).indexOf(l.toUpperCase());
  return i < 0 ? 99 : i;
};

const STAGE_CODE: Record<Stage, string> = { fondasi: "F", transisi: "T", pendalaman: "P", lanjut: "L" };

export function stageCode(stage: Stage): string {
  return STAGE_CODE[stage];
}

const CEFR_ORDER = ["A1", "A2", "B1", "B2", "C1", "C2"];

/** Rentang level dari daftar level ("B1", "B1-B2", null diabaikan): "B1–C1", "B2", atau null. Pemisah rentang: tanda pisah en (seperti di mapping.json). */
export function cefrRange(levels: readonly (string | null | undefined)[]): string | null {
  const found: number[] = [];
  for (const l of levels) {
    if (!l) continue;
    for (const part of String(l).split(/[-–]/)) {
      const i = CEFR_ORDER.indexOf(part.trim().toUpperCase());
      if (i >= 0) found.push(i);
    }
  }
  if (found.length === 0) return null;
  const lo = Math.min(...found);
  const hi = Math.max(...found);
  return lo === hi ? CEFR_ORDER[lo] : `${CEFR_ORDER[lo]}–${CEFR_ORDER[hi]}`;
}

function supportFor(links: SupportLink[]): SupportLink[] {
  const seen = new Set<string>();
  const out: SupportLink[] = [];
  for (const l of links) {
    if (!l.href || seen.has(l.href)) continue;
    seen.add(l.href);
    out.push(l);
    if (out.length >= MAX_SUPPORT) break;
  }
  return out;
}

/** Bangun peta belajar dari data. Lihat PathInput dan LearningPath untuk bentuk masukan dan keluaran. */
export function buildLearningPath(input: PathInput): LearningPath {
  const labelOf = input.labelOf ?? ((p: string) => SUPPORT_LABELS[p] ?? prettyPath(p));
  const progressBySlug = new Map(input.unitProgress.map((p) => [p.unit_slug, p]));

  // --- Kursus Dasar → level A0..A2 (urut level, lalu sort_order) ---
  type Raw = Omit<PathItem, "n" | "state"> & { done: boolean };
  const courseGroups: { code: string; raws: Raw[] }[] = [];
  if (input.courseVisible) {
    const codes = Array.from(new Set(input.units.map((u) => u.cefr_level))).sort((a, b) => levelRank(a) - levelRank(b) || a.localeCompare(b));
    for (const code of codes) {
      const own = input.units.filter((u) => u.cefr_level === code).sort((a, b) => a.sort_order - b.sort_order);
      const raws: Raw[] = own.map((u, i) => {
        const p = progressBySlug.get(u.slug);
        const total = (u.steps?.length ?? 0) || (u.ready_steps ?? 0);
        const stepIndex = Math.max(0, Math.floor(p?.step_index ?? 0));
        const done = !!p?.completed_at;
        const grammar = (u.steps ?? []).filter((s) => s.type === "grammar" && s.topic_slug).map((s) => ({ label: s.title || labelOf("/english-lab/grammar"), href: `/english-lab/grammar/${s.topic_slug}` }));
        return {
          code: `${code}.${i + 1}`,
          kind: "unit" as const,
          slug: u.slug,
          title: u.title,
          href: `/kursus/${u.slug}`,
          continueHref: `/kursus/${u.slug}`,
          started: done || stepIndex > 0,
          empty: u.ready_steps === 0,
          progress: { done: done ? total : Math.min(stepIndex, total), total },
          support: supportFor(grammar),
          done,
        };
      });
      courseGroups.push({ code, raws });
    }
  }

  // --- Modul Belajar → tahap Fondasi..Lanjut (urut sort_order mata pelajaran) ---
  const stageGroups: { stage: Stage; raws: Raw[] }[] = [];
  if (input.studyVisible) {
    const ordered = orderSubjects(input.subjects);
    for (const stage of STAGES) {
      const own = ordered.filter((s) => s.stage === stage);
      if (own.length === 0) continue;
      const raws: Raw[] = own.map((s, i) => {
        const ls = lessonsOf(input.lessons, s.slug);
        const doneCount = ls.filter((l) => input.completedLessons.has(l.slug)).length;
        const firstOpen = ls.find((l) => !input.completedLessons.has(l.slug));
        const tools = ls.flatMap((l) => l.tool_paths ?? []).map((p) => ({ label: labelOf(p), href: p }));
        return {
          code: `${STAGE_CODE[stage]}.${i + 1}`,
          kind: "subject" as const,
          slug: s.slug,
          title: s.title,
          href: `/modul/${s.slug}`,
          continueHref: firstOpen ? `/modul/${s.slug}/${firstOpen.slug}` : `/modul/${s.slug}`,
          started: doneCount > 0,
          empty: ls.length === 0,
          progress: { done: doneCount, total: ls.length },
          support: supportFor(tools),
          done: ls.length > 0 && doneCount === ls.length,
        };
      });
      stageGroups.push({ stage, raws });
    }
  }

  const order: Raw[] = [...courseGroups.flatMap((g) => g.raws), ...stageGroups.flatMap((g) => g.raws)];
  const m = order.length;

  // --- Pilih "Sekarang": yang sedang dikerjakan lebih dulu; selain itu yang pertama belum selesai ---
  const userRank = input.cefr ? levelRank(input.cefr) : 0;
  const skipCourse = userRank >= levelRank("B1") && stageGroups.length > 0;
  const startable = (r: Raw) => !r.done && !r.empty;
  let currentIdx = order.findIndex((r) => startable(r) && r.started);
  if (currentIdx < 0) currentIdx = order.findIndex((r) => startable(r) && !(skipCourse && r.kind === "unit"));
  if (currentIdx < 0) currentIdx = order.findIndex(startable);

  const stateOf = (r: Raw, idx: number): ModuleState => (r.done ? "done" : idx === currentIdx ? "current" : "todo");
  const items: PathItem[] = order.map((r, idx) => ({
    code: r.code,
    kind: r.kind,
    slug: r.slug,
    title: r.title,
    href: r.href,
    continueHref: r.continueHref,
    started: r.started,
    empty: r.empty,
    progress: r.progress,
    support: r.support,
    n: idx + 1,
    state: stateOf(r, idx),
  }));
  const byRaw = new Map(order.map((r, i) => [r, items[i]]));

  const levels: PathLevel[] = courseGroups.map((g) => {
    const its = g.raws.map((r) => byRaw.get(r)!);
    const done = its.filter((i) => i.state === "done").length;
    const refs = input.units.filter((u) => u.cefr_level === g.code).map((u) => u.cefr_ref);
    return { code: g.code, items: its, done, total: its.length, open: its.some((i) => i.state === "current"), range: cefrRange(refs) };
  });
  const stages: PathStageGroup[] = stageGroups.map((g) => {
    const its = g.raws.map((r) => byRaw.get(r)!);
    const done = its.filter((i) => i.state === "done").length;
    const subjectSlugs = new Set(its.map((i) => i.slug));
    const range = cefrRange(input.lessons.filter((l) => subjectSlugs.has(l.subject_slug)).map((l) => l.cefr_level));
    return { stage: g.stage, label: STAGE_LABELS[g.stage], blurb: STAGE_BLURBS[g.stage], items: its, done, total: its.length, open: its.some((i) => i.state === "current"), range };
  });
  // Bila tidak ada modul "Sekarang" (semua selesai atau belum ada isi), buka grup pertama
  if (![...levels, ...stages].some((g) => g.open)) {
    const first = levels[0] ?? stages[0];
    if (first) first.open = true;
  }

  // --- Gerbang Tes Naik Level: setelah level kursus terakhir (A2 pada data sekarang); hanya informasi ---
  const gates: PathGate[] = [];
  const lastLevel = levels[levels.length - 1];
  if (lastLevel && lastLevel.total > 0) {
    const complete = lastLevel.done === lastLevel.total;
    const target = input.levelUpTarget ?? "B1";
    const ready = complete && !!input.levelUpTarget;
    gates.push({
      after: lastLevel.code,
      target,
      ready,
      href: "/english-lab/level-test",
      note: ready
        ? `Semua modul ${lastLevel.code} selesai. Tes Naik Level ke ${target} bisa kamu ambil kapan saja.`
        : "Tes ini hanya memberi tahu seberapa siap kamu naik level. Tidak ada yang terkunci.",
    });
  }

  // --- Ringkasan ---
  const current = currentIdx >= 0 ? items[currentIdx] : null;
  let doneItem: PathItem | null = null;
  const before = currentIdx >= 0 ? items.slice(0, currentIdx) : items;
  for (let i = before.length - 1; i >= 0; i--) if (before[i].state === "done") { doneItem = before[i]; break; }
  const nextItem = currentIdx >= 0 ? items.slice(currentIdx + 1).find((i) => i.state !== "done" && !i.empty) ?? null : null;

  let groupCode: string | null = null;
  let groupKind: PathSummary["groupKind"] = null;
  let groupLabel: string | null = null;
  let percent = 0;
  let nextLabel: string | null = null;
  if (current) {
    const lv = levels.find((l) => l.items.includes(current));
    const st = stages.find((s) => s.items.includes(current));
    if (lv) {
      groupKind = "level";
      groupCode = lv.code;
      groupLabel = `Level ${lv.code}`;
      percent = lv.total ? Math.round((lv.done / lv.total) * 100) : 0;
      const idx = levels.indexOf(lv);
      nextLabel = levels[idx + 1] ? levels[idx + 1].code : gates.length ? "Tes Naik Level" : stages[0] ? `tahap ${stages[0].label}` : null;
    } else if (st) {
      groupKind = "stage";
      groupCode = st.stage;
      groupLabel = `Tahap ${st.label}`;
      percent = st.total ? Math.round((st.done / st.total) * 100) : 0;
      const idx = stages.indexOf(st);
      nextLabel = stages[idx + 1] ? `tahap ${stages[idx + 1].label}` : null;
    }
  }
  const startableAll = items.filter((i) => !i.empty);
  const allDone = startableAll.length > 0 && startableAll.every((i) => i.state === "done");
  if (!current && allDone) percent = 100;

  return {
    summary: {
      groupCode,
      groupKind,
      groupLabel,
      percentToNext: percent,
      nextLabel,
      done: doneItem,
      current,
      next: nextItem,
      indexOf: current ? { n: current.n, m } : m > 0 ? { n: 0, m } : null,
      allDone,
    },
    levels,
    gates,
    stages,
    fallback: m === 0,
  };
}

/** Kode mata pelajaran ("F.2") tanpa membangun seluruh peta; selaras dengan kode di buildLearningPath. */
export function subjectCode(subjects: readonly PathSubject[], slug: string): string | null {
  const subject = subjects.find((s) => s.slug === slug);
  if (!subject || !(STAGES as readonly string[]).includes(subject.stage)) return null;
  const own = orderSubjects(subjects.filter((s) => s.stage === subject.stage));
  return `${STAGE_CODE[subject.stage as Stage]}.${own.findIndex((s) => s.slug === slug) + 1}`;
}

/** Kode unit kursus ("A1.3") tanpa membangun seluruh peta; selaras dengan kode di buildLearningPath. */
export function unitCode(units: readonly PathUnit[], slug: string): string | null {
  const unit = units.find((u) => u.slug === slug);
  if (!unit) return null;
  const own = units.filter((u) => u.cefr_level === unit.cefr_level).sort((a, b) => a.sort_order - b.sort_order);
  return `${unit.cefr_level}.${own.findIndex((u) => u.slug === slug) + 1}`;
}

/** Nama pendek tiap level kursus (tanpa klaim CEFR; A0 adalah jalur masuk produk). */
export const LEVEL_NAMES: Record<string, string> = { A0: "Pra-pemula", A1: "Pemula", A2: "Dasar", B1: "Menengah", B2: "Menengah atas", C1: "Mahir" };

export interface PathWindow {
  /** Judul grup yang sedang dikerjakan: "A1 Pemula" atau "Fondasi". */
  title: string;
  kind: "level" | "stage";
  done: number;
  total: number;
  /** Paling banyak `size` titik: dua sebelum "Sekarang", "Sekarang", satu sesudahnya; bergeser di awal/akhir grup. */
  points: PathItem[];
  /** Indeks "Sekarang" di dalam `points`. */
  currentIndex: number;
  /** Nomor urut tiap titik di dalam grupnya (1-based), sejajar dengan `points`. */
  localNumbers: number[];
}

/** Jendela jalur berliku untuk Beranda dan panel Peta (D2): titik di sekitar modul "Sekarang" dalam grupnya. null bila tidak ada. */
export function pathWindow(path: LearningPath, size = 4): PathWindow | null {
  const cur = path.summary.current;
  if (!cur) return null;
  const level = path.levels.find((l) => l.items.includes(cur));
  const stage = level ? undefined : path.stages.find((g) => g.items.includes(cur));
  const group = level ?? stage;
  if (!group) return null;
  const items = group.items;
  const c = items.indexOf(cur);
  let start = Math.max(0, c - 2);
  let end = start + size;
  if (end > items.length) {
    end = items.length;
    start = Math.max(0, end - size);
  }
  const points = items.slice(start, end);
  return {
    title: level ? `${level.code} ${LEVEL_NAMES[level.code] ?? ""}`.trim() : (stage as PathStageGroup).label,
    kind: level ? "level" : "stage",
    done: group.done,
    total: group.total,
    points,
    currentIndex: c - start,
    localNumbers: points.map((_, i) => start + i + 1),
  };
}

/** Cari modul berdasarkan jenis dan slug (dipakai halaman pelajaran untuk menampilkan kode modul). */
export function findPathItem(path: LearningPath, kind: PathItem["kind"], slug: string): PathItem | null {
  for (const g of [...path.levels, ...path.stages]) {
    const hit = g.items.find((i) => i.kind === kind && i.slug === slug);
    if (hit) return hit;
  }
  return null;
}
