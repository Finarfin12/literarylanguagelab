import AnimatedPage from "@/components/AnimatedPage";
import LearningMapView from "@/components/belajar/LearningMapView";
import { getRequestUser } from "@/utils/supabase/get-user";
import { loadLearningPath } from "@/lib/learning-path-server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Peta Belajar · Literary Language Lab" };

/** Peta Belajar (K2-K3, K18): satu jalur dari Kursus Dasar (A0-A2) ke tahap Modul Belajar, dengan posisi dan tombol Lanjutkan. */
export default async function BelajarPage() {
  const { supabase, user } = await getRequestUser();
  const profile = user ? await supabase.from("profiles").select("cefr_level").eq("id", user.id).maybeSingle() : { data: null };
  const cefr = (profile.data?.cefr_level as string | null) ?? null;
  const { path, previewOnly } = await loadLearningPath(supabase, user?.id, { cefr });
  return (
    <AnimatedPage>
      <LearningMapView path={path} previewOnly={previewOnly} />
    </AnimatedPage>
  );
}
