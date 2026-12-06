import { createClient } from "@/utils/supabase/server";
import { getRequestUser } from "@/utils/supabase/get-user";
import Link from "next/link";
import { BookOpen, BookMarked, Clock, CheckCircle2, TrendingUp, ChevronRight, Library, Camera, Wrench, Languages, GraduationCap } from "lucide-react";
import VocabChart from "@/components/dashboard/VocabChart";
import AnimatedPage from "@/components/AnimatedPage";
import { Badge, ButtonLink, Card, CardTitle, EmptyState, ProgressBar, SectionHeading } from "@/components/ui/primitives";
import { LEARNING_ROOMS, homeShortcuts } from "@/lib/rooms";
import WotdCard from "@/components/wotd/WotdCard";
import { getNextStep, isBeginnerHome } from "@/lib/next-step";
import { neighborLevels } from "@/lib/cefr";
import { loadLevelUpTarget } from "@/lib/level-up-target";
import { loadLearningPath } from "@/lib/learning-path-server";
import { shelfHref, titleFromKey } from "@/lib/reading-shelf";
import { isPlaceholderMeta } from "@/lib/book-blocks";
import { coverUrlForKey } from "@/lib/book-cover";
import BookCover from "@/components/baca/BookCover";
import { pathWindow } from "@/lib/learning-path";
import { toolsForGoal } from "@/lib/menu-config";
import Kala from "@/components/illustrations/Kala";
import WavyBand from "@/components/learn/WavyBand";
import FocusCard from "@/components/learn/FocusCard";
import LearningPath from "@/components/learn/LearningPath";
import AskKalaCard from "@/components/kala-chat/AskKalaCard";

import { GOAL_LABELS, isLearningGoal, type LearningGoal } from "@/lib/learning-goals";

type RecentSession = {
  text_id: string | null;
  last_active_at: string | null;
  time_spent_seconds: number | null;
  texts: { title: string | null; author: string | null } | { title: string | null; author: string | null }[] | null;
  // Kolom dari migrasi 0005 (opsional sampai migrasi dijalankan)
  source_key?: string | null;
  source_title?: string | null;
  source_author?: string | null;
  progress_pct?: number | null;
};

// Profil untuk personalisasi. learning_goal dari migrasi 0006: jika belum ada, ambil cefr_level saja.
type LevelTextCandidate = { id: string; title: string; word_count: number | null };

async function loadPersonalization(supabase: Awaited<ReturnType<typeof createClient>>, userId: string | undefined) {
  const empty = { goal: null as LearningGoal | null, cefr: null as string | null, levelTexts: [] as LevelTextCandidate[] };
  if (!userId) return empty;
  const full = await supabase.from("profiles").select("cefr_level, learning_goal").eq("id", userId).maybeSingle();
  let goal: LearningGoal | null = null;
  let cefr: string | null = null;
  if (!full.error) {
    goal = isLearningGoal(full.data?.learning_goal) ? full.data.learning_goal : null;
    cefr = (full.data?.cefr_level as string | null) ?? null;
  } else {
    const basic = await supabase.from("profiles").select("cefr_level").eq("id", userId).maybeSingle();
    cefr = (basic.data?.cefr_level as string | null) ?? null;
  }

  // Kandidat bacaan sesuai level (Library berjenjang, migrasi 0007). Diambil di sini supaya berjalan
  // paralel dengan query beranda lain; jika kolom cefr_level belum ada, query error dan saran dilewati.
  const level = neighborLevels(cefr, 0, 0)[0];
  if (!level) return { goal, cefr, levelTexts: [] as LevelTextCandidate[] };
  const { data, error } = await supabase
    .from("texts")
    .select("id, title, word_count")
    .eq("is_public", true)
    .eq("cefr_level", level)
    .order("created_at", { ascending: false })
    .limit(20);
  return { goal, cefr, levelTexts: error ? [] : ((data || []) as LevelTextCandidate[]) };
}

// Fase 15: topik grammar yang jadwal reviewnya sudah lewat (tabel grammar_progress, migrasi 0012). Sebelum migrasi: null.
async function loadGrammarDue(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string | undefined
): Promise<{ count: number; slug: string; title: string } | null> {
  if (!userId) return null;
  try {
    const { data, error } = await supabase
      .from("grammar_progress")
      .select("topic_slug, completed_at, next_review_at")
      .eq("user_id", userId)
      .not("completed_at", "is", null)
      .lte("next_review_at", new Date().toISOString())
      .order("next_review_at", { ascending: true });
    if (error || !data || data.length === 0) return null;
    const { data: topic } = await supabase.from("grammar_topics").select("title").eq("slug", data[0].topic_slug).maybeSingle();
    return { count: data.length, slug: data[0].topic_slug as string, title: (topic?.title as string | undefined) ?? "Grammar" };
  } catch {
    return null;
  }
}

const SESSION_COLUMNS ="text_id, time_spent_seconds, last_active_at, texts(title, author)";

function formatAgo(iso: string | null) {
  if (!iso) return "";
  const diffMin = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (diffMin < 60) return `${Math.max(diffMin, 1)} menit lalu`;
  const diffHour = Math.round(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  return `${Math.round(diffHour / 24)} hari lalu`;
}

export default async function DashboardPage() {
  const { supabase, user } = await getRequestUser();

  const now = new Date().toISOString();
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

  const [vocabRes, dueRes, dueWordsRes, reviewedRes, sessionsRes, newVocabRes, personal, levelUpTarget, grammarDue] = await Promise.all([
    // Total kosa kata
    supabase.from("vocabulary").select("*", { count: "exact", head: true }).eq("user_id", user?.id),
    // Jumlah kata jatuh tempo
    supabase.from("vocabulary").select("*", { count: "exact", head: true }).eq("user_id", user?.id).lte("next_review_at", now),
    // Contoh kata jatuh tempo
    supabase.from("vocabulary").select("id, word").eq("user_id", user?.id).lte("next_review_at", now).order("next_review_at", { ascending: true }).limit(6),
    // Review minggu ini
    supabase
      .from("activity_logs")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user?.id)
      .eq("action_type", "reviewed_vocab")
      .gte("created_at", oneWeekAgo.toISOString()),
    // Sesi baca (teks selesai, waktu baca, lanjutkan membaca)
    supabase
      .from("reading_sessions")
      .select(`${SESSION_COLUMNS}, source_key, source_title, source_author, progress_pct`)
      .eq("user_id", user?.id)
      .order("last_active_at", { ascending: false }),
    // Pertumbuhan kosa kata 7 hari
    supabase.from("vocabulary").select("created_at").eq("user_id", user?.id).gte("created_at", oneWeekAgo.toISOString()),
    // Tujuan belajar & level untuk "Langkah berikutnya"
    loadPersonalization(supabase, user?.id),
    loadLevelUpTarget(supabase, user?.id),
    loadGrammarDue(supabase, user?.id),
  ]);

  const vocabCount = vocabRes.count || 0;
  const dueCount = dueRes.count || 0;
  const dueWords = dueWordsRes.data || [];
  const reviewedThisWeek = reviewedRes.count || 0;
  // Sebelum migrasi 0005 kolom posisi belum ada: ambil ulang tanpa kolom tersebut
  const sessionsData = sessionsRes.error
    ? (await supabase.from("reading_sessions").select(SESSION_COLUMNS).eq("user_id", user?.id).order("last_active_at", { ascending: false })).data
    : sessionsRes.data;
  const readingSessions = (sessionsData || []) as RecentSession[];
  const sessionKey = (s: RecentSession) => s.text_id || s.source_key || "";

  const completedTexts = new Set(readingSessions.map(sessionKey).filter(Boolean)).size;
  const weeklySeconds = readingSessions
    .filter((s) => s.last_active_at && s.last_active_at >= oneWeekAgo.toISOString())
    .reduce((acc, s) => acc + (s.time_spent_seconds || 0), 0);
  const weeklyMinutes = Math.round(weeklySeconds / 60);

  // Lanjutkan Membaca: 3 bacaan terakhir (teks Library maupun buku Gutenberg), satu entri per bacaan
  const seen = new Set<string>();
  const continueReading = readingSessions
    .filter((s) => {
      const key = sessionKey(s);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 3)
    .map((s) => {
      const text = Array.isArray(s.texts) ? s.texts[0] : s.texts;
      const gutenbergId = s.source_key?.startsWith("gutenberg_") ? s.source_key.slice("gutenberg_".length) : null;
      // Placeholder tersimpan ("Unknown Title", ...) tidak ditampilkan: pakai judul dari kunci sumber
      const rawTitle = text?.title || s.source_title;
      const title = isPlaceholderMeta(rawTitle) ? titleFromKey(gutenbergId) : (rawTitle as string);
      const rawAuthor = text?.author || s.source_author;
      const author = isPlaceholderMeta(rawAuthor) ? null : rawAuthor;
      return {
        id: sessionKey(s),
        // Judul dan penulis ikut di tautan supaya pembaca tidak bergantung pada Gutendex (bug "Unknown Title")
        href: shelfHref(gutenbergId, s.text_id, title, author ?? null),
        title,
        author,
        coverUrl: gutenbergId ? coverUrlForKey(gutenbergId) : null,
        lastActive: s.last_active_at,
        progress: s.progress_pct ?? null,
      };
    });

  // Bacaan sesuai level: teks terbit di level pengguna yang belum pernah dibuka
  const openedIds = new Set(readingSessions.map((s) => s.text_id).filter(Boolean) as string[]);
  const pick = personal.levelTexts.find((t) => !openedIds.has(t.id));
  const levelText = pick
    ? { title: pick.title, href: `/read/${pick.id}`, minutes: pick.word_count ? Math.max(1, Math.round(pick.word_count / 200)) : undefined }
    : null;

  const openReading = continueReading.find((t) => t.progress === null || t.progress < 100) ?? null;
  // Saran kursus dan modul berasal dari Peta Belajar yang sama (modul "Sekarang"), supaya Beranda dan Peta selalu searah.
  const loaded = await loadLearningPath(supabase, user?.id, { cefr: personal.cefr, levelUpTarget });
  const pathNow = loaded.path.summary.current;
  const courseUnit = pathNow?.kind === "unit" ? { title: pathNow.title, href: pathNow.continueHref, started: pathNow.started } : null;
  const studyLesson = pathNow?.kind === "subject" ? { title: pathNow.title, href: pathNow.continueHref, started: pathNow.started } : null;
  const completedUnits = loaded.completedUnits;
  // v6 (K5): level A2 ke bawah atau belum ada level melihat Beranda pemula: satu kartu Langkah berikutnya, paling banyak dua
  // kartu sekunder, sisanya di "Jelajahi lainnya". B1 ke atas melihat Beranda lama dengan Langkah berikutnya di atas.
  const beginnerHome = isBeginnerHome(personal.cefr);
  const suggestedStep = getNextStep({
    goal: personal.goal,
    cefr: personal.cefr,
    dueCount,
    grammarDue,
    courseUnit,
    studyLesson,
    completedUnits,
    continueReading: openReading ? { title: openReading.title, href: openReading.href } : null,
    levelText,
    levelUpTarget,
  });
  // Bab berjalan menjadi fokus Beranda; review tetap punya pintu sendiri tepat di bawahnya (D2).
  const nextStep = pathNow ? {
    href: pathNow.continueHref,
    title: `${pathNow.code} ${pathNow.title}`,
    reason: "Lanjutkan dari modul yang sedang kamu pelajari.",
    minutes: suggestedStep.href === pathNow.continueHref ? suggestedStep.minutes : undefined,
  } : suggestedStep;
  const goalForTools: LearningGoal = personal.goal ?? "umum";
  const recommendedTools = toolsForGoal(goalForTools, 6);


  const displayNameRaw = user?.user_metadata?.full_name || "Scholar";
  // Jalur berliku (D2): titik di sekitar modul "Sekarang" pada grupnya, dari data Peta yang sama dengan /belajar
  const window4 = pathWindow(loaded.path, 4);
  const shelf = continueReading[0] ?? null;
  const firstName = String(displayNameRaw).split(" ")[0];
  const hasHistory = vocabCount > 0 || (completedUnits ?? 0) > 0 || completedTexts > 0;
  const todayLabel = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" });
  const stepLabel = nextStep.href.startsWith("/kursus") || nextStep.href.startsWith("/modul") ? "Bab berikutnya" : "Langkah berikutnya";
  const stepCta = nextStep.href === "/review" ? "Mulai review" : nextStep.href.startsWith("/read") || nextStep.href.startsWith("/gutenberg") ? "Lanjutkan membaca" : "Lanjutkan";

  const chartData = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    const count = newVocabRes.data?.filter((v) => v.created_at.startsWith(dateStr)).length || 0;
    chartData.push({ date: d.toLocaleDateString("id-ID", { weekday: "short" }), count });
  }

  const stats = [
    { icon: Clock, color: "text-foreground", label: "Waktu baca minggu ini", value: weeklyMinutes, unit: "menit" },
    { icon: CheckCircle2, color: "text-foreground", label: "Teks dibaca", value: completedTexts },
    { icon: TrendingUp, color: "text-brand-ink", label: "Review minggu ini", value: reviewedThisWeek },
    { icon: BookMarked, color: "text-foreground", label: "Total kosa kata", value: vocabCount },
  ];


  const explore = (
    <>
        {/* Tiga pintasan (Fase 23.3): membuka bagian yang sudah ada, bukan katalog baru */}
        <nav aria-label="Pintasan utama" className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-10">
          {homeShortcuts({ courseHref: courseUnit?.href, readingHref: openReading?.href }).map((s, i) => {
            const Icon = [GraduationCap, BookOpen, Languages][i];
            return (
              <Link key={s.label} href={s.href} className="flex items-center gap-3 p-4 min-h-[56px] rounded-card border border-border bg-card hover:border-brand-solid transition-colors">
                <Icon className="w-5 h-5 text-brand-ink shrink-0" aria-hidden="true" />
                <span className="font-semibold text-foreground">{s.label}</span>
                <ChevronRight className="w-4 h-4 ml-auto text-muted-foreground shrink-0" aria-hidden="true" />
              </Link>
            );
          })}
        </nav>

        {/* Lanjutkan Membaca (rak bacaan) */}
        <section className="mb-10" aria-labelledby="rak-bacaan">
          <SectionHeading
            action={
              <Link href="/kata/teks" className="font-semibold text-brand-ink flex items-center gap-1 min-h-[44px]">
                Library <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            }
          >
            <span id="rak-bacaan">Lanjutkan Membaca</span>
          </SectionHeading>
          {continueReading.length > 0 ? (
            <ul className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
              {continueReading.map((t) => (
                <li key={t.id}>
                  <Link href={t.href} className="flex gap-4 h-full p-4 rounded-card border border-border bg-card hover:border-brand-solid transition-colors">
                    <BookCover title={t.title} subtitle={t.author} coverUrl={t.coverUrl} size="sm" />
                    <div className="min-w-0 flex-1 flex flex-col">
                      <p className="font-serif text-lg font-medium leading-tight text-foreground line-clamp-2">{t.title}</p>
                      <p className="text-xs text-muted-foreground mt-1 truncate">
                        {t.author ? `${t.author} · ` : ""}
                        {formatAgo(t.lastActive)}
                      </p>
                      {t.progress !== null && (
                        <div className="mt-auto pt-3">
                          <ProgressBar value={t.progress} label={`Progres membaca ${t.title}`} />
                          <p className="text-xs text-muted-foreground mt-1 nums">{Math.round(t.progress)}%</p>
                        </div>
                      )}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Card>
              <EmptyState
                icon={<Library className="w-8 h-8" />}
                title="Belum ada bacaan"
                description="Pilih teks dari Library atau buku klasik dari Public Domain Books."
                action={
                  <div className="flex flex-wrap gap-2 justify-center">
                    <ButtonLink href="/kata/teks">Buka Library</ButtonLink>
                    <ButtonLink href="/baca" variant="secondary">Baca Buku</ButtonLink>
                  </div>
                }
              />
            </Card>
          )}
        </section>

        {/* Tiga ruang belajar */}
        <section className="mb-10" aria-labelledby="tiga-ruang">
          <SectionHeading
            action={
              <Link href="/ruang" className="font-semibold text-brand-ink flex items-center gap-1 min-h-[44px]">
                Semua ruang <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            }
          >
            <span id="tiga-ruang">Tiga ruang belajar</span>
          </SectionHeading>
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
            {LEARNING_ROOMS.map((room) => (
              <li key={room.slug}>
                <Link href={`/ruang/${room.slug}`} className="block h-full p-5 rounded-card border border-border bg-card hover:border-brand-solid transition-colors">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-xs font-semibold ${room.goal === personal.goal ? "text-brand-ink" : "text-muted-foreground"}`}>{room.eyebrow}</span>
                    {room.goal === personal.goal && <Badge>Tujuanmu</Badge>}
                  </div>
                  <p className="font-serif text-xl font-medium leading-tight text-foreground mt-1">{room.title}</p>
                  <p className="text-sm text-muted-foreground mt-2 line-clamp-3">{room.description}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Kata hari ini: kata lokal + tombol Pelajari (AI hanya dipanggil saat ditekan) */}
        <section className="mb-10 max-w-md" aria-label="Kata hari ini">
          <WotdCard />
        </section>

        {/* Progres Pribadi */}
        <Card>
          <CardTitle icon={<TrendingUp className="w-5 h-5 text-brand-ink" />}>Progres Pribadi</CardTitle>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            {stats.map(({ icon: Icon, color, label, value, unit }) => (
              <div key={label} className="rounded-control bg-muted p-3 md:p-4">
                <Icon className={`w-4 h-4 ${color} mb-2`} aria-hidden="true" />
                <p className="font-serif text-[28px] md:text-3xl font-medium leading-none text-foreground nums">
                  {value}
                  {unit && <span className="text-sm font-sans font-normal text-muted-foreground"> {unit}</span>}
                </p>
                <p className="text-xs text-muted-foreground mt-1.5">{label}</p>
              </div>
            ))}
          </div>
          <h3 className="text-sm font-bold text-muted-foreground mb-3">Kosa kata baru, 7 hari terakhir</h3>
          <div className="h-[220px]">
            <VocabChart data={chartData} />
          </div>
        </Card>

        {/* Alat untuk kamu */}
        <Card className="mt-4 md:mt-6">
          <CardTitle icon={<Wrench className="w-5 h-5 text-brand-ink" />}>Alat untuk kamu</CardTitle>
          <p className="text-sm text-muted-foreground -mt-2 mb-4">Dipilih untuk tujuan: {GOAL_LABELS[goalForTools].title.toLowerCase()}. Ubah di Pengaturan.</p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {recommendedTools.map((t) => (
              <li key={t.path}>
                <Link href={t.path} className="block h-full p-3 min-h-[56px] rounded-control border border-border bg-card hover:bg-muted transition-colors">
                  <span className="block text-sm font-semibold text-foreground">{t.name}</span>
                  <span className="block text-xs text-muted-foreground mt-0.5">{t.description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        {/* Pintasan */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4 md:mt-6">
          {[
            { href: "/baca", label: "Baca Buku", icon: BookOpen },
            { href: "/library/add/ocr", label: "Scan Halaman", icon: Camera },
            { href: "/vocabulary", label: "Bank Kosakata", icon: BookMarked },
            { href: "/tools", label: "Kotak alat", icon: Wrench },
          ].map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex items-center gap-2 p-3 min-h-[48px] rounded-control border border-border bg-card hover:bg-muted text-sm font-semibold text-foreground transition-colors">
              <Icon className="w-4 h-4 text-brand-ink shrink-0" aria-hidden="true" /> {label}
            </Link>
          ))}
        </div>
    </>
  );

  return (
    <AnimatedPage className="max-w-[1040px] mx-auto pb-24">
      {/* Pita hijau bertepi gelombang + sapaan + Kala (D2) */}
      <WavyBand>
        <header className="px-4 md:px-6 pt-6 lg:pt-8 flex items-start gap-4 min-h-[200px]">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted-foreground">{todayLabel}</p>
            <h1 className="font-serif text-[40px] md:text-[56px] font-medium leading-[1.05] text-foreground mt-1">
              {hasHistory ? "Halo lagi," : "Halo,"} <em className="italic text-brand-ink">{firstName}.</em>
            </h1>
            <p className="text-muted-foreground mt-2 md:text-lg">{beginnerHome ? "Cukup satu langkah kecil hari ini." : "Lanjutkan bacaan dan ulangi kosa kata yang sudah waktunya."}</p>
          </div>
          <Kala pose="menyapa" size={132} className="shrink-0 -mb-6 lg:mt-12 lg:mr-6" />
        </header>

        <div className="px-4 md:px-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-6 lg:gap-10 mt-2">
          <div className="space-y-4 min-w-0">
            <FocusCard data-tour="langkah-berikutnya">
              <p className="text-sm font-semibold text-brand-ink">{stepLabel}{nextStep.minutes ? ` · ${nextStep.minutes} menit` : ""}</p>
              <p className="font-serif text-[28px] md:text-[34px] font-medium leading-[1.15] text-foreground mt-1">{nextStep.title}</p>
              <p className="text-base text-muted-foreground mt-2">{nextStep.reason}</p>
              {nextStep.href === "/review" && dueWords.length > 0 && (
                <p className="text-sm text-muted-foreground mt-3">{dueWords.map((w) => w.word).join(", ")}</p>
              )}
              <div className="mt-5">
                <ButtonLink href={nextStep.href} className="w-full sm:w-auto min-h-[48px] px-6">{stepCta}</ButtonLink>
              </div>
            </FocusCard>

            <AskKalaCard variant="home" />

            {dueCount > 0 && nextStep.href !== "/review" && (
              <Link href="/review" className="flex items-center gap-4 rounded-card border border-foreground/60 bg-warning-tint p-4 min-h-[64px]">
                <span className="font-serif text-[34px] font-medium leading-none text-foreground nums">{dueCount}</span>
                <span className="flex-1">
                  <span className="block text-foreground">kata sudah waktunya diulang</span>
                  <span className="block font-semibold text-brand-ink">Ulang sekarang</span>
                </span>
              </Link>
            )}
            {dueCount === 0 && grammarDue && !nextStep.href.startsWith("/english-lab/grammar/") && (
              <Link href={`/english-lab/grammar/${grammarDue.slug}?review=1`} className="flex items-center gap-4 rounded-card border border-foreground/60 bg-warning-tint p-4 min-h-[64px]">
                <span className="font-serif text-[34px] font-medium leading-none text-foreground nums">{grammarDue.count}</span>
                <span className="flex-1">
                  <span className="block text-foreground">topik grammar waktunya diulang</span>
                  <span className="block font-semibold text-brand-ink">{grammarDue.title}</span>
                </span>
              </Link>
            )}

            {shelf && (
              <section aria-labelledby="rak-bacaan-ringkas" className="hidden lg:block pt-2">
                <h2 id="rak-bacaan-ringkas" className="font-serif text-xl font-medium text-foreground mb-3">Rak bacaan</h2>
                <Link href={shelf.href} className="flex gap-4 items-start">
                  <BookCover title={shelf.title} subtitle={shelf.author} coverUrl={shelf.coverUrl} size="sm" />
                  <span className="min-w-0 pt-1">
                    <span className="block font-serif text-lg font-medium leading-tight text-foreground">{shelf.title}</span>
                    <span className="block text-sm text-muted-foreground">{shelf.author ? `${shelf.author} · ` : ""}{shelf.progress !== null ? `${Math.round(shelf.progress)}% dibaca` : formatAgo(shelf.lastActive)}</span>
                    <span className="block font-semibold text-brand-ink mt-1">Lanjut baca</span>
                  </span>
                </Link>
              </section>
            )}
          </div>

          {window4 && (
            <section aria-labelledby="jalurmu" className="min-w-0 lg:pt-2">
              <div className="flex items-end justify-between gap-3 mb-2">
                <h2 id="jalurmu" className="font-serif text-2xl font-medium text-foreground">Jalurmu di {window4.title}</h2>
                <span className="text-sm text-muted-foreground nums shrink-0">{window4.done} dari {window4.total}</span>
              </div>
              <LearningPath points={window4.points} currentIndex={window4.currentIndex} localNumbers={window4.localNumbers} />
              <Link href="/belajar" className="inline-flex items-center gap-1 min-h-[44px] font-semibold text-brand-ink">
                Lihat Peta Belajar <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </section>
          )}
        </div>
      </WavyBand>

      <div className="px-4 md:px-6">
        {beginnerHome ? (
          <details className="mt-8 group">
            <summary className="inline-flex items-center gap-2 min-h-[44px] cursor-pointer font-semibold text-brand-ink list-none [&::-webkit-details-marker]:hidden">
              <ChevronRight className="w-4 h-4 transition-transform group-open:rotate-90" aria-hidden="true" />
              Jelajahi lainnya
            </summary>
            <div className="mt-6">{explore}</div>
          </details>
        ) : (
          <div className="mt-10">{explore}</div>
        )}
      </div>
    </AnimatedPage>
  );
}
