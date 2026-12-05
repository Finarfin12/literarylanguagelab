import { getRequestUser } from "@/utils/supabase/get-user";
import AnimatedPage from "@/components/AnimatedPage";
import VocabHubView from "@/components/kata/VocabHubView";
import { buildVocabHub } from "@/lib/vocab-hub";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kata · Literary Language Lab" };

/** Hub Kata (K10): jumlah tersimpan dan jatuh tempo, lalu pintu ke Tersimpan, Review, Vocab Lab, Kosakata Inti, Idiom, Kamus. */
export default async function KataPage() {
  const { supabase, user } = await getRequestUser();
  const now = new Date().toISOString();
  const [savedRes, dueRes] = user
    ? await Promise.all([
        supabase.from("vocabulary").select("*", { count: "exact", head: true }).eq("user_id", user.id),
        supabase.from("vocabulary").select("*", { count: "exact", head: true }).eq("user_id", user.id).lte("next_review_at", now),
      ])
    : [{ count: 0 }, { count: 0 }];
  const hub = buildVocabHub({ saved: savedRes.count ?? 0, due: dueRes.count ?? 0 });
  return (
    <AnimatedPage>
      <VocabHubView hub={hub} />
    </AnimatedPage>
  );
}
