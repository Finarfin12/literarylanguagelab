import { getRequestUser } from "@/utils/supabase/get-user";
import AnimatedPage from "@/components/AnimatedPage";
import PageTitle from "@/components/PageTitle";
import Kala from "@/components/illustrations/Kala";
import KataTabs from "@/components/kata/KataTabs";
import VocabLab from "@/components/vocab-lab/VocabLab";
import { coreLevelFor } from "@/lib/vocab-lab";

export const dynamic = "force-dynamic";
export const metadata = { title: "Vocab Lab · Kata · Literary Language Lab" };

/** Tab Vocab Lab di Kata (spek 12, T8): latihan 10 kata dengan tujuh format. Menggantikan Flashcard SRS. */
export default async function VocabLabPage() {
  const { supabase, user } = await getRequestUser();
  let saved = 0;
  let due = 0;
  let level = "A1";
  if (user) {
    const now = new Date().toISOString();
    const [s, d, p] = await Promise.all([
      supabase.from("vocabulary").select("*", { count: "exact", head: true }).eq("user_id", user.id),
      supabase.from("vocabulary").select("*", { count: "exact", head: true }).eq("user_id", user.id).lte("next_review_at", now),
      supabase.from("profiles").select("cefr_level").eq("id", user.id).maybeSingle(),
    ]);
    saved = s.count ?? 0;
    due = d.count ?? 0;
    level = coreLevelFor(p.data?.cefr_level as string | null | undefined);
  }
  return (
    <AnimatedPage>
      <div className="mx-auto w-full max-w-[760px] px-4 md:px-6 pt-6 pb-24 lg:pb-12">
        <PageTitle title="Kata" kala={<Kala pose="membaca" size={88} />}>Latihan 10 kata dengan tujuh format, sekitar lima menit.</PageTitle>
        <KataTabs active="lab" />
        <VocabLab saved={saved} due={due} level={level} />
      </div>
    </AnimatedPage>
  );
}
