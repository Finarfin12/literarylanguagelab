import Link from "next/link";
import { ChevronRight, GraduationCap } from "lucide-react";
import { createClient } from "@/utils/supabase/server";
import AnimatedPage from "@/components/AnimatedPage";
import PageTitle from "@/components/PageTitle";
import Kala from "@/components/illustrations/Kala";
import KataTabs from "@/components/kata/KataTabs";
import { EmptyState } from "@/components/ui/primitives";
import TopicList, { type TopicSummary } from "../../english-lab/grammar/TopicList";

export const dynamic = "force-dynamic";
export const metadata = { title: "Grammar · Kata · Literary Language Lab" };

/** Tab Grammar di Kata (S2): topik dikelompokkan Dasar, Intermediate, dan Pro dari grammar_topics.cefr_level, plus Grammar Clinic. */
export default async function KataGrammarPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("grammar_topics")
    .select("slug, title, cefr_level, sort_order, summary_id")
    .order("sort_order", { ascending: true });

  const topics = (data || []) as TopicSummary[];
  const notReady = error && (error.code === "42P01" || error.code === "PGRST205");

  return (
    <AnimatedPage>
      <div className="mx-auto w-full max-w-[960px] px-4 md:px-6 pt-6 pb-24 lg:pb-12">
        <PageTitle title="Kata" kala={<Kala pose="membaca" size={88} />}>Topik grammar berurutan dari dasar sampai lanjutan. Mulai dari atas, centang yang sudah kamu kuasai.</PageTitle>
        <KataTabs active="grammar" />

        <Link href="/english-lab/grammar-clinic" className="mb-8 flex items-center gap-3 min-h-[64px] px-4 rounded-card border border-border bg-card hover:bg-muted/60 transition-colors">
          <span className="flex-1 min-w-0">
            <span className="block font-semibold text-foreground">Grammar Clinic</span>
            <span className="block text-sm text-muted-foreground leading-snug">Latihan dan penjelasan tata bahasa untuk kalimat yang kamu ragukan.</span>
          </span>
          <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden="true" />
        </Link>

        {notReady || topics.length === 0 ? (
          <EmptyState
            icon={<GraduationCap className="w-8 h-8" />}
            title="Topik grammar belum tersedia"
            description={notReady ? "Migrasi 0007 belum dijalankan." : "Admin dapat menambah topik di Admin → Konten."}
          />
        ) : (
          <TopicList topics={topics} />
        )}
      </div>
    </AnimatedPage>
  );
}
