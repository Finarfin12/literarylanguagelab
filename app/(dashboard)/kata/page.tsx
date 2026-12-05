import { getRequestUser } from "@/utils/supabase/get-user";
import AnimatedPage from "@/components/AnimatedPage";
import VocabHubView from "@/components/kata/VocabHubView";
import { buildVocabHub } from "@/lib/vocab-hub";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kata · Literary Language Lab" };

/** Hub Kata (K10): jumlah tersimpan dan jatuh tempo, lalu pintu ke Tersimpan, Kosakata Inti, Kamus, Idiom, Glosarium, dan daftar Alat kata. Tab lain: Vocab Lab, Grammar, Teks. */
export default async function KataPage() {
  const { supabase, user } = await getRequestUser();
  const now = new Date().toISOString();
  const [savedRes, dueRes, idiomRes] = user
    ? await Promise.all([
        supabase.from("vocabulary").select("*", { count: "exact", head: true }).eq("user_id", user.id),
        supabase.from("vocabulary").select("*", { count: "exact", head: true }).eq("user_id", user.id).lte("next_review_at", now),
        supabase.from("idioms").select("*", { count: "exact", head: true }),
      ])
    : [{ count: 0 }, { count: 0 }, { count: null, error: null }];
  // Tabel idiom kosong (0 baris di produksi): kartu Idiom menampilkan keadaan kosong yang jujur. Kueri gagal = jumlah tidak diketahui.
  const idioms = "error" in idiomRes && idiomRes.error ? null : (idiomRes.count ?? null);
  const hub = buildVocabHub({ saved: savedRes.count ?? 0, due: dueRes.count ?? 0, idioms });
  return (
    <AnimatedPage>
      <VocabHubView hub={hub} />
    </AnimatedPage>
  );
}
