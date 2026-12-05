import Link from "next/link";
import { getRequestUser } from "@/utils/supabase/get-user";
import AnimatedPage from "@/components/AnimatedPage";
import ProfileHeader from "@/components/profile/ProfileHeader";
import LevelReport from "@/components/profile/LevelReport";
import LearningSummary from "@/components/profile/LearningSummary";
import RecentActivity, { type ActivityRow } from "@/components/profile/RecentActivity";
import TranslatorStageCard from "@/components/profile/TranslatorStageCard";
import { formatDateId } from "@/lib/levels";
import { loadLearningPath } from "@/lib/learning-path-server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Profil · Literary Language Lab" };

/**
 * Profil (spek 15): kepala bergaya gabungan, satu kartu Rapor level, Ringkasan belajar, Aktivitas terakhir, lalu Tentang saya
 * (hanya bila ada biografi) dan baris Komunitas (hanya bila ada pengikut atau yang diikuti). Tanpa lencana.
 */
export default async function ProfilePage() {
  const { supabase, user } = await getRequestUser();
  if (!user) return <div className="flex-1 flex items-center justify-center p-8"><p>Kamu belum masuk.</p></div>;

  const now = new Date().toISOString();
  // eslint-disable-next-line react-hooks/purity -- komponen server: waktu permintaan, bukan render ulang klien
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
  const [profileRes, savedRes, dueRes, sessionsRes, reviewsRes, logsRes, followersRes, followingRes] = await Promise.all([
    supabase.from("profiles").select("cefr_level").eq("id", user.id).maybeSingle(),
    supabase.from("vocabulary").select("*", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("vocabulary").select("*", { count: "exact", head: true }).eq("user_id", user.id).lte("next_review_at", now),
    supabase.from("reading_sessions").select("text_id, source_key").eq("user_id", user.id),
    supabase.from("activity_logs").select("*", { count: "exact", head: true }).eq("user_id", user.id).eq("action_type", "reviewed_vocab").gte("created_at", weekAgo),
    supabase.from("activity_logs").select("id, action_type, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(5),
    supabase.from("user_follows").select("*", { count: "exact", head: true }).eq("following_id", user.id),
    supabase.from("user_follows").select("*", { count: "exact", head: true }).eq("follower_id", user.id),
  ]);

  const level = (profileRes.data?.cefr_level as string | null | undefined) || null;
  const loaded = await loadLearningPath(supabase, user.id, { cefr: level });
  const modulesDone =
    loaded.path.levels.reduce((n, l) => n + l.items.filter((i) => i.state === "done").length, 0) +
    loaded.path.stages.reduce((n, g) => n + g.items.filter((i) => i.state === "done").length, 0);
  const textsRead = new Set((sessionsRes.data ?? []).map((s: { text_id: string | null; source_key: string | null }) => s.text_id || s.source_key).filter(Boolean)).size;

  const meta = (user.user_metadata ?? {}) as { full_name?: string; avatar_url?: string; about_me?: string };
  const name = meta.full_name || user.email?.split("@")[0] || "Pembaca";
  const bio = meta.about_me?.trim() || "";
  const followers = followersRes.count ?? 0;
  const following = followingRes.count ?? 0;

  return (
    <AnimatedPage>
      <ProfileHeader name={name} since={formatDateId(new Date(user.created_at))} avatarUrl={meta.avatar_url} />
      <div className="relative mx-auto w-full max-w-[960px] px-4 md:px-6 pb-24 lg:pb-12">
        <LevelReport level={level} />
        <TranslatorStageCard />
        <LearningSummary s={{ saved: savedRes.count ?? 0, due: dueRes.count ?? 0, textsRead, modulesDone, reviewsWeek: reviewsRes.count ?? 0 }} />
        <RecentActivity rows={(logsRes.data ?? []) as ActivityRow[]} />
        {bio && (
          <section aria-labelledby="tentang-saya" className="mt-10">
            <h2 id="tentang-saya" className="font-serif text-2xl font-medium text-foreground mb-2">Tentang saya</h2>
            <p className="text-foreground leading-relaxed max-w-2xl whitespace-pre-line">{bio}</p>
          </section>
        )}
        {(followers > 0 || following > 0) && (
          <p className="mt-10 text-sm text-muted-foreground">
            Komunitas: <span className="nums">{followers}</span> pengikut · <span className="nums">{following}</span> mengikuti
            {" "}<Link href="/community" className="font-semibold text-brand-ink">Buka Jejaring Pembaca</Link>
          </p>
        )}
      </div>
    </AnimatedPage>
  );
}
